using System.Security.Claims;
using System.Text.Json;
using Affiliate.Api.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Affiliate.Api;

internal static class ReconciliationEndpoints
{
    private const long CommissionReviewThreshold = 500;
    private static readonly string[] States = ["pending", "verified", "approved", "held", "paid"];

    public static void MapReconciliationEndpoints(this WebApplication app)
    {
        app.MapGet("/api/agent/commissions", AgentList).RequireAuthorization("approved-agent").RequireRateLimiting("affiliate");
        var admin = app.MapGroup("/api/admin").RequireAuthorization("admin").RequireRateLimiting("affiliate");
        admin.MapGet("/commissions", AdminList);
        admin.MapPost("/commissions", Import);
        admin.MapPut("/commissions/{id:guid}/status", ChangeStatus);
        admin.MapGet("/payouts", Payouts);
        admin.MapPost("/payouts", RecordPayout);
    }

    private static Task<IResult> AgentList(ClaimsPrincipal user, AffiliateDbContext db, CancellationToken token,
        string? status = null, int offset = 0) => List(db, token, status, AgentEndpoints.Subject(user), offset);

    private static Task<IResult> AdminList(AffiliateDbContext db, CancellationToken token,
        string? status = null, Guid? affiliateId = null, int offset = 0) => List(db, token, status, affiliateId, offset);

    private static async Task<IResult> List(AffiliateDbContext db, CancellationToken token, string? status,
        Guid? affiliateId, int offset)
    {
        if (offset < 0 || status is not null && !States.Contains(status))
            return Results.BadRequest();
        var results = await db.ManualCommissions.AsNoTracking().Include(x => x.Link).ThenInclude(x => x.Program)
            .Where(x => (status == null || x.Status == status) && (affiliateId == null || x.AffiliateId == affiliateId))
            .OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Skip(offset).Take(200).ToArrayAsync(token);
        return Results.Ok(results.Select(Format));
    }

    private static async Task<IResult> Import(ImportInput input, ClaimsPrincipal user, AppSettings settings,
        AffiliateDbContext db, CancellationToken token)
    {
        var reference = input.ExternalReference?.Trim();
        var hold = Normalize(input.HoldReason);
        var now = DateTimeOffset.UtcNow;
        var reportedAt = input.ReportedAt?.ToUniversalTime();
        if (!ValidReference(reference) || input.AmountMinor is <= 0 or > 1_000_000_000_000 || hold is { Length: > 400 }
            || reportedAt > now.AddMinutes(5))
            return Results.Problem("Enter a valid Payhip report reference and the exact confirmed amount in Ghana pesewas.", statusCode: 400);

        var normalized = reference!.ToLowerInvariant();
        await using var transaction = await db.Database.BeginTransactionAsync(token);
        await PayhipSales.LockAsync(db, normalized, token);
        async Task<ManualCommission?> Existing() => await db.ManualCommissions.AsNoTracking()
            .Include(x => x.Link).ThenInclude(x => x.Program)
            .SingleOrDefaultAsync(x => x.ExternalReference.ToLower() == normalized, token);
        IResult Replay(ManualCommission prior) =>
            prior.LinkId == input.LinkId && prior.AmountMinor == input.AmountMinor
                && prior.ReportedAt == reportedAt && prior.ReferralClickId == input.ReferralClickId
                ? Results.Ok(Format(prior))
                : Results.Problem("This Payhip report reference has already been recorded with different details.", statusCode: 409);
        if (await Existing() is { } existing)
            return Replay(existing);

        var link = await db.Links.AsNoTracking().Include(x => x.Program)
            .SingleOrDefaultAsync(x => x.Id == input.LinkId && x.Program.Slug != null
                && x.Program.PayhipProductUrl != null && x.Program.Currency == settings.Currency
                && db.AgentProfiles.Any(agent => agent.Id == x.AffiliateId), token);
        if (link is null)
            return Results.Problem("Select a Smart Cedi agent and product mapping.", statusCode: 400);

        if (input.ReferralClickId is { } clickId)
        {
            var occurred = reportedAt ?? now;
            if (!await db.ReferralClicks.AnyAsync(x => x.Id == clickId && x.AffiliateId == link.AffiliateId
                && x.CreatedAt <= occurred && x.CreatedAt >= occurred.AddDays(-30), token))
                return Results.Problem("The selected referral does not match this agent or the attribution period.", statusCode: 400);
        }

        var reviewer = AgentEndpoints.Subject(user);
        var commission = new ManualCommission { Id = Guid.NewGuid(), LinkId = link.Id, AffiliateId = link.AffiliateId,
            ExternalReference = reference!, AmountMinor = input.AmountMinor, Currency = settings.Currency,
            Status = hold is null ? "pending" : "held", HoldReason = hold, CreatedAt = now, UpdatedAt = now,
            ReportedAt = reportedAt, CreatedBy = reviewer, UpdatedBy = reviewer, ReferralClickId = input.ReferralClickId };
        db.ManualCommissions.Add(commission);
        try
        {
            await db.SaveChangesAsync(token);
        }
        catch (DbUpdateException error) when (AgentEndpoints.UniqueViolation(error))
        {
            await transaction.RollbackAsync(token);
            db.Entry(commission).State = EntityState.Detached;
            return await Existing() is { } concurrent ? Replay(concurrent) : Results.Conflict();
        }
        await PayhipSales.LinkCommissionAsync(db, commission, link.ProgramId, token);
        await transaction.CommitAsync(token);
        commission.Link = link;
        return Results.Json(Format(commission), statusCode: 201);
    }

    private static async Task<IResult> ChangeStatus(Guid id, ReviewInput input, ClaimsPrincipal user,
        AffiliateDbContext db, CancellationToken token)
    {
        var reason = Normalize(input.HoldReason);
        if (input.Status is null || !States.Contains(input.Status) || input.Status == "paid"
            || input.Status == "held" && (reason is null || reason.Length > 400))
            return Results.Problem("Select a valid review step. An on-hold commission requires a reason.", statusCode: 400);
        var prior = await db.ManualCommissions.AsNoTracking().Include(x => x.Link).ThenInclude(x => x.Program)
            .SingleOrDefaultAsync(x => x.Id == id, token);
        if (prior is null)
            return Results.NotFound();
        if (prior.Status == input.Status && (input.Status != "held" || prior.HoldReason == reason))
            return Results.Ok(Format(prior));
        if ((prior.Status, input.Status) is not (("pending", "verified") or ("verified", "approved")
            or ("pending" or "verified" or "approved" or "held", "held") or ("held", "pending")))
            return Results.Problem("This commission cannot move to the selected status.", statusCode: 409);

        var now = DateTimeOffset.UtcNow;
        var reviewer = AgentEndpoints.Subject(user);
        var hold = input.Status == "held" ? reason : null;
        await using var transaction = await db.Database.BeginTransactionAsync(token);
        var affected = await db.ManualCommissions.Where(x => x.Id == id && x.Status == prior.Status
                && x.UpdatedAt == prior.UpdatedAt && x.PayoutId == null)
            .ExecuteUpdateAsync(set => set.SetProperty(x => x.Status, input.Status).SetProperty(x => x.HoldReason, hold)
                .SetProperty(x => x.UpdatedAt, now).SetProperty(x => x.UpdatedBy, reviewer), token);
        if (affected == 0)
            return Results.Conflict();
        db.OutboxMessages.Add(Outbox("commission.reviewed.v1",
            new { CommissionId = id, input.Status, OccurredAt = now }, now));
        await db.SaveChangesAsync(token);
        await transaction.CommitAsync(token);
        prior.Status = input.Status;
        prior.HoldReason = hold;
        prior.UpdatedAt = now;
        return Results.Ok(Format(prior));
    }

    private static async Task<IResult> Payouts(AffiliateDbContext db, CancellationToken token,
        Guid? affiliateId = null, int offset = 0)
    {
        if (offset < 0)
            return Results.BadRequest();
        var payouts = await db.Payouts.AsNoTracking().Where(x => affiliateId == null || x.AffiliateId == affiliateId)
            .OrderByDescending(x => x.PaidAt).ThenBy(x => x.Id).Skip(offset).Take(200).ToArrayAsync(token);
        return Results.Ok(payouts);
    }

    private static async Task<IResult> RecordPayout(PayoutInput input, ClaimsPrincipal user, AppSettings settings,
        AffiliateDbContext db, CancellationToken token)
    {
        var reference = input.Reference?.Trim();
        var network = input.MobileMoneyNetwork?.Trim();
        var lastFour = input.RecipientLastFour?.Trim();
        if (input.AffiliateId == Guid.Empty || !ValidReference(reference) || input.CommissionIds is not { Length: > 0 and <= 100 }
            || input.CommissionIds.Any(x => x == Guid.Empty) || input.CommissionIds.Distinct().Count() != input.CommissionIds.Length
            || network is not ("MTN" or "Telecel" or "AT") || lastFour is not { Length: 4 } || !lastFour.All(char.IsAsciiDigit))
            return Results.Problem("Select approved commissions and enter the confirmed Mobile Money reference, network, and last four digits.", statusCode: 400);

        var normalized = reference!.ToLowerInvariant();
        Task<Payout?> Existing() => db.Payouts.AsNoTracking().SingleOrDefaultAsync(x => x.Reference.ToLower() == normalized, token);
        async Task<IResult> Replay(Payout prior)
        {
            var recorded = await db.ManualCommissions.AsNoTracking().Where(x => x.PayoutId == prior.Id)
                .Select(x => x.Id).ToArrayAsync(token);
            return prior.AffiliateId == input.AffiliateId && prior.MobileMoneyNetwork == network
                && prior.RecipientLastFour == lastFour && input.CommissionIds.ToHashSet().SetEquals(recorded)
                ? Results.Ok(prior)
                : Results.Problem("This Mobile Money reference has already been used for a different payout.", statusCode: 409);
        }
        if (await Existing() is { } existing)
            return await Replay(existing);

        await using var transaction = await db.Database.BeginTransactionAsync(token);
        var agents = await db.AgentProfiles.FromSql($"""
            SELECT * FROM affiliate.agent_profiles WHERE id = {input.AffiliateId} AND status = 'approved' FOR SHARE
            """).AsNoTracking().ToListAsync(token);
        if (agents.Count != 1)
            return Results.Problem("Payouts require an approved agent.", statusCode: 409);
        var selected = db.ManualCommissions.Where(x => input.CommissionIds.Contains(x.Id)
            && x.AffiliateId == input.AffiliateId && x.Currency == settings.Currency && x.Status == "approved" && x.PayoutId == null);
        var values = await selected.Select(x => x.AmountMinor).ToArrayAsync(token);
        if (values.Length != input.CommissionIds.Length)
        {
            await transaction.RollbackAsync(token);
            if (await Existing() is { } concurrent)
                return await Replay(concurrent);
            return Results.Problem("One or more selected commissions are no longer approved for this agent.", statusCode: 409);
        }

        var now = DateTimeOffset.UtcNow;
        var reviewer = AgentEndpoints.Subject(user);
        var payout = new Payout { Id = Guid.NewGuid(), AffiliateId = input.AffiliateId, Reference = reference,
            AmountMinor = values.Sum(), Currency = settings.Currency, PaidAt = now, RecordedBy = reviewer,
            MobileMoneyNetwork = network, RecipientLastFour = lastFour };
        db.Payouts.Add(payout);
        db.OutboxMessages.Add(Outbox("payout.recorded.v1",
            new { PayoutId = payout.Id, payout.AmountMinor, payout.Currency, OccurredAt = now }, now));
        try
        {
            await db.SaveChangesAsync(token);
            var changed = await selected.ExecuteUpdateAsync(set => set.SetProperty(x => x.Status, "paid")
                .SetProperty(x => x.PayoutId, payout.Id).SetProperty(x => x.UpdatedAt, now)
                .SetProperty(x => x.UpdatedBy, reviewer), token);
            if (changed != values.Length)
                return Results.Conflict();
            await transaction.CommitAsync(token);
            return Results.Json(payout, statusCode: 201);
        }
        catch (DbUpdateException error) when (AgentEndpoints.UniqueViolation(error))
        {
            await transaction.RollbackAsync(token);
            db.Entry(payout).State = EntityState.Detached;
            return await Existing() is { } concurrent ? await Replay(concurrent) : Results.Conflict();
        }
        catch (PostgresException error) when (error.SqlState is PostgresErrorCodes.DeadlockDetected
            or PostgresErrorCodes.SerializationFailure)
        {
            return Results.Conflict();
        }
    }

    private static object Format(ManualCommission record) => new
    {
        record.Id, record.LinkId, record.AffiliateId, ProgramName = record.Link.Program.Name, record.AmountMinor,
        record.Currency, record.ExternalReference, record.Status, record.HoldReason, record.CreatedAt, record.UpdatedAt,
        record.ReportedAt, record.PayoutId, RequiresAmountReview = record.AmountMinor > CommissionReviewThreshold
    };

    private static string? Normalize(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();

    internal static OutboxMessage Outbox(string type, object payload, DateTimeOffset now) => new()
    {
        Id = Guid.NewGuid(), Type = type, Payload = JsonSerializer.Serialize(payload, JsonSerializerOptions.Web),
        CreatedAt = now, AvailableAt = now
    };
    internal static bool ValidReference(string? reference) => reference is { Length: > 0 and <= 128 }
        && reference.All(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_' or '.' or '/' or '#' or ':');

    private sealed record ImportInput(Guid LinkId, long AmountMinor, string? ExternalReference, string? HoldReason,
        DateTimeOffset? ReportedAt, Guid? ReferralClickId);
    private sealed record ReviewInput(string? Status, string? HoldReason);
    private sealed record PayoutInput(Guid AffiliateId, string? Reference, Guid[]? CommissionIds, string? MobileMoneyNetwork,
        string? RecipientLastFour);
}
