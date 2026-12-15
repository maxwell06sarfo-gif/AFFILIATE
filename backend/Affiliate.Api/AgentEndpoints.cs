using System.Security.Claims;
using System.Security.Cryptography;
using Affiliate.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Affiliate.Api;

internal sealed class ApprovedAgentRequirement : IAuthorizationRequirement;

internal sealed class ApprovedAgentHandler(AffiliateDbContext db) : AuthorizationHandler<ApprovedAgentRequirement>
{
    protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, ApprovedAgentRequirement requirement)
    {
        if (!Guid.TryParse(context.User.FindFirstValue("sub"), out var id))
            return;
        var token = (context.Resource as HttpContext)?.RequestAborted ?? CancellationToken.None;
        if (await db.AgentProfiles.AnyAsync(x => x.Id == id && x.Status == "approved", token))
            context.Succeed(requirement);
    }
}

internal static class AgentEndpoints
{
    private static readonly string[] AgentStates = ["pending", "approved", "rejected", "suspended"];

    public static void MapAgentEndpoints(this WebApplication app)
    {
        var agent = app.MapGroup("/api/agent").RequireAuthorization("affiliate").RequireRateLimiting("affiliate");
        agent.MapGet("/profile", Profile);
        agent.MapPost("/application", Apply);
        var admin = app.MapGroup("/api/admin").RequireAuthorization("admin").RequireRateLimiting("affiliate");
        admin.MapGet("/agents", List);
        admin.MapPut("/agents/{id:guid}/status", ChangeStatus);
        admin.MapPut("/agents/{id:guid}/payhip", ConfigureAutomaticMapping);
        admin.MapGet("/links", Mappings);
        admin.MapPut("/links/{id:guid}/payhip", UpdateMapping);
        admin.MapPut("/agents/{id:guid}/programs/{programId:guid}/payhip", UpsertMapping);
    }

    private static async Task<IResult> Profile(ClaimsPrincipal user, AffiliateDbContext db, CancellationToken token)
    {
        var profile = await db.AgentProfiles.FindAsync([Subject(user)], token);
        return profile is null ? Results.NotFound() : Results.Ok(profile);
    }

    private static async Task<IResult> Apply(ApplicationInput input, ClaimsPrincipal user, AffiliateDbContext db,
        CancellationToken token)
    {
        var name = input.DisplayName?.Trim();
        var preference = string.IsNullOrWhiteSpace(input.PayoutPreference) ? null : input.PayoutPreference.Trim();
        if (name is not { Length: > 0 and <= 120 } || preference is { Length: > 40 })
            return Results.Problem("Enter a name and an optional payout preference.", statusCode: 400);
        var id = Subject(user);
        if (await db.AgentProfiles.FindAsync([id], token) is { } existing)
            return Results.Ok(existing);
        var profile = new AgentProfile { Id = id, DisplayName = name, PayoutPreference = preference,
            Status = "pending", CreatedAt = DateTimeOffset.UtcNow };
        db.AgentProfiles.Add(profile);
        try
        {
            await db.SaveChangesAsync(token);
            return Results.Created("/api/agent/profile", profile);
        }
        catch (DbUpdateException error) when (UniqueViolation(error))
        {
            db.Entry(profile).State = EntityState.Detached;
            existing = await db.AgentProfiles.FindAsync([id], token);
            return existing is null ? Results.StatusCode(503) : Results.Ok(existing);
        }
    }

    private static async Task<IResult> List(AffiliateDbContext db, CancellationToken token, string? status = null,
        int offset = 0)
    {
        if (offset < 0 || status is not null && !AgentStates.Contains(status))
            return Results.BadRequest();
        var profiles = await db.AgentProfiles.AsNoTracking().Where(x => status == null || x.Status == status)
            .OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Skip(offset).Take(200)
            .Select(x => new { x.Id, x.AgentCode, x.DisplayName, x.Status, x.PayoutPreference, x.CreatedAt, x.ReviewedAt,
                HasPayhipAutoMapping = x.PayhipAffiliateKey != null,
                Clicks = db.ReferralClicks.LongCount(click => click.AffiliateId == x.Id),
                Conversions = db.ManualCommissions.LongCount(commission => commission.AffiliateId == x.Id
                    && (commission.Status == "verified" || commission.Status == "approved" || commission.Status == "paid")),
                PaidMinor = db.ManualCommissions.Where(commission => commission.AffiliateId == x.Id
                    && commission.Status == "paid").Sum(commission => commission.AmountMinor) })
            .ToArrayAsync(token);
        return Results.Ok(profiles);
    }

    private static async Task<IResult> ConfigureAutomaticMapping(Guid id, AutomaticMappingInput input,
        AffiliateDbContext db, CancellationToken token)
    {
        string? key = null;
        string? productCode = null;
        if (input.AffiliateUrl is not null)
        {
            if (!input.AllProductsConfirmed || !PayhipAutomation.TryAffiliate(input.AffiliateUrl.Trim(), out productCode, out key))
                return Results.Problem("Paste a Payhip product affiliate link and confirm access to all eligible products.", statusCode: 400);
        }

        await using var transaction = await db.Database.BeginTransactionAsync(token);
        await PayhipAutomation.LockAsync(db, token);
        if (key is not null)
        {
            var proofUrls = await db.Programs.AsNoTracking().Where(product => product.DeletedAt == null
                && product.Currency == "GHS" && product.PayhipProductUrl != null)
                .Select(product => product.PayhipProductUrl).ToListAsync(token);
            if (!proofUrls.Any(url => PayhipAutomation.TryProduct(url, out var code) && code == productCode))
                return Results.Problem("The Payhip affiliate link must reference an existing catalog product.", statusCode: 400);

            var otherUrls = await db.Links.AsNoTracking().Where(link => link.AffiliateId != id && link.PayhipAffiliateUrl != null
                    && (link.PayhipAffiliateUrl.EndsWith("/" + key) || link.PayhipAffiliateUrl.EndsWith("/" + key + "/")))
                .Select(link => link.PayhipAffiliateUrl).ToListAsync(token);
            if (otherUrls.Any(url => PayhipAutomation.TryAffiliate(url, out _, out var usedKey) && usedKey == key))
                return Results.Problem("This Payhip affiliate key belongs to another agent mapping.", statusCode: 409);
        }

        try
        {
            var updated = await db.AgentProfiles.Where(x => x.Id == id && (key == null || x.Status == "approved"))
                .ExecuteUpdateAsync(set => set.SetProperty(x => x.PayhipAffiliateKey, key), token);
            if (updated == 0)
                return Results.NotFound();
            if (key is not null)
                await PayhipAutomation.EnsureLinksAsync(db, id, null, token);
            await transaction.CommitAsync(token);
            return Results.NoContent();
        }
        catch (PostgresException error) when (error.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return Results.Problem("This Payhip affiliate key is already assigned.", statusCode: 409);
        }
    }

    private static async Task<IResult> ChangeStatus(Guid id, StatusInput input, ClaimsPrincipal user,
        AffiliateDbContext db, CancellationToken token)
    {
        if (input.Status is null || !AgentStates.Contains(input.Status))
            return Results.BadRequest();
        var profile = await db.AgentProfiles.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, token);
        if (profile is null)
            return Results.NotFound();
        if (profile.Status == input.Status)
            return Results.Ok(profile);
        if ((profile.Status, input.Status) is not (("pending", "approved" or "rejected")
            or ("approved", "suspended") or ("suspended", "approved") or ("rejected", "pending" or "approved")))
            return Results.Conflict();
        var now = DateTimeOffset.UtcNow;
        var reviewer = Subject(user);
        var updated = await db.AgentProfiles.Where(x => x.Id == id && x.Status == profile.Status)
            .ExecuteUpdateAsync(set => set.SetProperty(x => x.Status, input.Status)
                .SetProperty(x => x.ReviewedAt, now).SetProperty(x => x.ReviewedBy, reviewer), token);
        if (updated == 0)
            return Results.Conflict();
        profile.Status = input.Status;
        profile.ReviewedAt = now;
        profile.ReviewedBy = reviewer;
        return Results.Ok(profile);
    }

    private static async Task<IResult> Mappings(AffiliateDbContext db, AppSettings settings, CancellationToken token,
        Guid? agentId = null, Guid? programId = null, int offset = 0)
    {
        if (offset < 0)
            return Results.BadRequest();
        var query = from link in db.Links.AsNoTracking()
                    join profile in db.AgentProfiles.AsNoTracking() on link.AffiliateId equals profile.Id
                    where (!agentId.HasValue || link.AffiliateId == agentId) && (!programId.HasValue || link.ProgramId == programId)
                        && link.Program.Slug != null && link.Program.DeletedAt == null
                    orderby link.CreatedAt descending, link.Id
                    select new { link.Id, AgentId = link.AffiliateId, profile.DisplayName, link.ProgramId,
                        ProgramName = link.Program.Name, Code = profile.AgentCode, link.PayhipAffiliateUrl,
                        link.Program.PayhipProductUrl, link.Program.PayhipAutoEligible, profile.PayhipAffiliateKey,
                        Url = settings.StoreOrigin + "/ref/" + profile.AgentCode + "/" + link.Program.Slug };
        var mappings = await query.Skip(offset).Take(200).ToArrayAsync(token);
        return Results.Ok(mappings.Select(mapping =>
        {
            var effective = PayhipAutomation.Resolve(mapping.PayhipAffiliateUrl, mapping.PayhipProductUrl,
                mapping.PayhipAutoEligible, mapping.PayhipAffiliateKey);
            return new { mapping.Id, mapping.AgentId, mapping.DisplayName, mapping.ProgramId, mapping.ProgramName,
                mapping.Code, mapping.Url, PayhipAffiliateUrl = effective,
                MappingSource = mapping.PayhipAffiliateUrl is not null ? "manual" : effective is not null ? "automatic" : null };
        }));
    }

    private static async Task<IResult> UpdateMapping(Guid id, MappingInput input, AffiliateDbContext db, PayhipUrls urls,
        CancellationToken token)
    {
        var key = await db.Links.Where(x => x.Id == id).Select(x => new { x.AffiliateId, x.ProgramId })
            .SingleOrDefaultAsync(token);
        return key is null ? Results.NotFound() : await UpsertMapping(key.AffiliateId, key.ProgramId, input, db, urls, token);
    }

    private static async Task<IResult> UpsertMapping(Guid id, Guid programId, MappingInput input, AffiliateDbContext db,
        PayhipUrls urls, CancellationToken token)
    {
        var url = input.PayhipAffiliateUrl?.Trim();
        if (!string.IsNullOrEmpty(url) && !urls.IsAllowed(url))
            return Results.Problem("Use an HTTPS Payhip affiliate URL.", statusCode: 400);
        var canonical = string.IsNullOrEmpty(url) ? null : new Uri(url).AbsoluteUri;
        await using var transaction = await db.Database.BeginTransactionAsync(token);
        await PayhipAutomation.LockAsync(db, token);
        if (PayhipAutomation.TryAffiliate(canonical, out _, out var key)
            && await db.AgentProfiles.AnyAsync(x => x.Id != id && x.PayhipAffiliateKey == key, token))
            return Results.Problem("This Payhip affiliate key is assigned to another agent.", statusCode: 409);
        var profile = await db.AgentProfiles.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id && x.Status == "approved", token);
        var program = await db.Programs.AsNoTracking().SingleOrDefaultAsync(x => x.Id == programId && x.Slug != null && x.DeletedAt == null
            && x.PayhipProductUrl != null, token);
        if (profile is null || program is null)
            return Results.NotFound();
        var link = await EnsureLinkAsync(db, id, programId, token);
        try
        {
            var updated = await db.Links.Where(x => x.Id == link.Id && x.Program.DeletedAt == null)
                .ExecuteUpdateAsync(set => set.SetProperty(x => x.PayhipAffiliateUrl, canonical), token);
            if (updated == 0)
                return Results.NotFound();
        }
        catch (PostgresException error) when (error.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return Results.Problem("This Payhip URL is assigned to another agent for this product.", statusCode: 409);
        }
        await transaction.CommitAsync(token);
        var effective = PayhipAutomation.Resolve(canonical, program.PayhipProductUrl, program.PayhipAutoEligible, profile.PayhipAffiliateKey);
        return Results.Ok(new { link.Id, AgentId = id, profile.DisplayName, ProgramId = programId, ProgramName = program.Name,
            Code = profile.AgentCode, PayhipAffiliateUrl = effective,
            MappingSource = canonical is not null ? "manual" : effective is not null ? "automatic" : null });
    }

    internal static async Task<AffiliateLink> EnsureLinkAsync(AffiliateDbContext db, Guid affiliateId, Guid programId,
        CancellationToken token)
    {
        var link = await Existing();
        if (link is not null)
            return link;
        link = new AffiliateLink { Id = Guid.NewGuid(), AffiliateId = affiliateId, ProgramId = programId,
            Code = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(12)), CreatedAt = DateTimeOffset.UtcNow };
        db.Links.Add(link);
        try
        {
            await db.SaveChangesAsync(token);
            return link;
        }
        catch (DbUpdateException error) when (UniqueViolation(error))
        {
            db.Entry(link).State = EntityState.Detached;
            if (await Existing() is { } concurrent)
                return concurrent;
            throw;
        }
        Task<AffiliateLink?> Existing() => db.Links.AsNoTracking().SingleOrDefaultAsync(
            x => x.AffiliateId == affiliateId && x.ProgramId == programId, token);
    }

    internal static bool UniqueViolation(DbUpdateException error) =>
        error.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };

    internal static Guid Subject(ClaimsPrincipal user) => Guid.Parse(user.FindFirstValue("sub")!);

    private sealed record ApplicationInput(string? DisplayName, string? PayoutPreference);
    private sealed record StatusInput(string? Status);
    private sealed record MappingInput(string? PayhipAffiliateUrl);
    private sealed record AutomaticMappingInput(string? AffiliateUrl, bool AllProductsConfirmed);
}
