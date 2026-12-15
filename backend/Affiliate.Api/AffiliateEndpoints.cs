using System.Security.Claims;
using Affiliate.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Affiliate.Api;

internal static class AffiliateEndpoints
{
    public static void MapAffiliateEndpoints(this WebApplication app)
    {
        var affiliate = app.MapGroup("/api").RequireAuthorization("approved-agent").RequireRateLimiting("affiliate");
        affiliate.MapGet("/programs", GetPrograms);
        affiliate.MapGet("/links", GetLinks);
        affiliate.MapPost("/links", CreateLink);
        affiliate.MapGet("/dashboard", Dashboard);
    }

    private static async Task<IResult> GetPrograms(ClaimsPrincipal user, OfferCache cache,
        AffiliateDbContext db, AppSettings settings, CancellationToken token, int offset = 0)
    {
        if (offset is < 0 or > 100_000)
            return Results.BadRequest();
        var products = await cache.ProgramsAsync(db, settings, token, offset);
        if (products.Length == 0)
            return Results.Ok(products);

        var subject = AgentEndpoints.Subject(user);
        var automatic = await db.AgentProfiles.Where(agent => agent.Id == subject)
            .Select(agent => agent.PayhipAffiliateKey != null).SingleAsync(token);
        var programIds = products.Select(product => product.Id).ToArray();
        var configured = await db.Links.AsNoTracking()
            .Where(link => link.AffiliateId == subject && programIds.Contains(link.ProgramId)
                && (link.PayhipAffiliateUrl != null || automatic && link.Program.PayhipAutoEligible))
            .Select(link => link.ProgramId).ToListAsync(token);
        var mapped = configured.ToHashSet();
        return Results.Ok(products.Select(product => product with { HasPayhipMapping = mapped.Contains(product.Id) }));
    }

    private static async Task<IResult> GetLinks(ClaimsPrincipal user, AffiliateDbContext db, AppSettings settings,
        CancellationToken token, int offset = 0)
    {
        if (offset < 0)
            return Results.BadRequest();
        var id = AgentEndpoints.Subject(user);
        var profile = await db.AgentProfiles.AsNoTracking().SingleAsync(x => x.Id == id, token);
        var links = await db.Links.AsNoTracking().Where(x => x.AffiliateId == id && x.Program.IsActive && x.Program.DeletedAt == null
                && x.Program.Slug != null && x.Program.PayhipProductUrl != null)
            .OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Skip(offset).Take(200)
            .Select(x => new { x.Id, x.ProgramId, x.Program.Slug, x.CreatedAt,
                HasPayhipMapping = x.PayhipAffiliateUrl != null || profile.PayhipAffiliateKey != null && x.Program.PayhipAutoEligible })
            .ToArrayAsync(token);
        return Results.Ok(links.Select(x => Link(x.Id, x.ProgramId, x.Slug!, x.CreatedAt, profile.AgentCode, x.HasPayhipMapping, settings)));
    }

    private static async Task<IResult> CreateLink(CreateLinkRequest request, ClaimsPrincipal user,
        AffiliateDbContext db, AppSettings settings, CancellationToken token)
    {
        var id = AgentEndpoints.Subject(user);
        var program = await ReferralEndpoints.ActiveProducts(db, settings).FirstOrDefaultAsync(x => x.Id == request.ProgramId, token);
        if (program is null)
            return Results.NotFound();
        var profile = await db.AgentProfiles.AsNoTracking().SingleAsync(x => x.Id == id, token);
        var link = await AgentEndpoints.EnsureLinkAsync(db, id, program.Id, token);
        return Results.Ok(Link(link.Id, program.Id, program.Slug!, link.CreatedAt, profile.AgentCode,
            PayhipAutomation.Resolve(link.PayhipAffiliateUrl, program.PayhipProductUrl,
                program.PayhipAutoEligible, profile.PayhipAffiliateKey) is not null, settings));
    }

    private static async Task<IResult> Dashboard(ClaimsPrincipal user, AffiliateDbContext db, AppSettings settings,
        CancellationToken token)
    {
        var id = AgentEndpoints.Subject(user);
        var profile = await db.AgentProfiles.AsNoTracking().SingleAsync(x => x.Id == id, token);
        var ownClicks = db.ReferralClicks.AsNoTracking().Where(x => x.AffiliateId == id);
        var records = db.ManualCommissions.AsNoTracking().Where(x => x.AffiliateId == id && x.Currency == settings.Currency);
        var summaries = await records.GroupBy(x => x.Status).Select(x => new { x.Key, Count = x.LongCount(),
            AmountMinor = x.Sum(record => record.AmountMinor) }).ToDictionaryAsync(x => x.Key, token);
        long Amount(string status) => summaries.GetValueOrDefault(status)?.AmountMinor ?? 0;
        long Count(string status) => summaries.GetValueOrDefault(status)?.Count ?? 0;
        var recentClicks = await ownClicks.OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Take(10)
            .Select(x => new Activity("click", x.ProgramId == null ? "Store visit" : "Product visit", x.CreatedAt, null))
            .ToArrayAsync(token);
        var recentCommissions = await records.OrderByDescending(x => x.UpdatedAt).ThenBy(x => x.Id).Take(10)
            .Select(x => new Activity("conversion", x.Link.Program.Name, x.UpdatedAt, x.AmountMinor)).ToArrayAsync(token);
        return Results.Ok(new
        {
            Clicks = await ownClicks.LongCountAsync(token),
            Conversions = Count("verified") + Count("approved") + Count("paid"),
            RevenueMinor = 0,
            CommissionMinor = Amount("verified") + Amount("approved") + Amount("paid"),
            PendingMinor = Amount("pending"),
            VerifiedMinor = Amount("verified"),
            ApprovedMinor = Amount("approved"),
            HeldMinor = Amount("held"),
            PaidMinor = Amount("paid"),
            settings.Currency,
            GeneralLink = Share(profile.AgentCode, null, settings),
            RecentActivity = recentClicks.Concat(recentCommissions).OrderByDescending(x => x.OccurredAt).Take(10)
        });
    }

    private static object Link(Guid id, Guid programId, string slug, DateTimeOffset createdAt, string code,
        bool hasPayhipMapping, AppSettings settings) => new { Id = id, ProgramId = programId, Code = code, Slug = slug,
            Url = Share(code, slug, settings), CreatedAt = createdAt, HasPayhipMapping = hasPayhipMapping };

    private static string Share(string code, string? slug, AppSettings settings) =>
        slug is null ? $"{settings.StoreOrigin}/ref/{code}" : $"{settings.StoreOrigin}/ref/{code}/{slug}";

    private sealed record CreateLinkRequest(Guid ProgramId);
    private sealed record Activity(string Type, string Label, DateTimeOffset OccurredAt, long? AmountMinor);
}


