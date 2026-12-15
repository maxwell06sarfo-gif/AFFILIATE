using Affiliate.Api.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Affiliate.Api;

internal sealed class PayhipUrls(IConfiguration config)
{
    private readonly HashSet<string> _allowed = config.GetSection("Payhip:AllowedHosts").GetChildren()
        .Select(x => x.Value?.Trim()).OfType<string>().Where(x => x.Length > 0)
        .Concat(["payhip.com", "www.payhip.com"]).ToHashSet(StringComparer.OrdinalIgnoreCase);

    public bool IsAllowed(string url) => url.Length <= 2048 && Uri.TryCreate(url, UriKind.Absolute, out var uri)
        && uri.Scheme == Uri.UriSchemeHttps && uri.UserInfo.Length == 0 && uri.IsDefaultPort
        && uri.AbsoluteUri.Length <= 2048 && uri.AbsolutePath is not ("" or "/") && _allowed.Contains(uri.IdnHost);
}

internal static class ReferralEndpoints
{
    private const string AttributionCookie = "__Host-smartcedi_ref";
    private const int AttributionDays = 30;

    internal static void MapReferralEndpoints(this WebApplication app)
    {
        app.MapGet("/api/store/products", Catalogue);
        app.MapGet("/ref/{code}/{slug?}", Refer);
        app.MapGet("/affiliate/checkout/{slug}", Checkout);
        app.MapGet("/r/{code}", () => Results.StatusCode(410));
        app.MapGet("/api/checkout/{code}", () => Results.StatusCode(410));
    }

    private static async Task<IResult> Refer(string code, string? slug, HttpContext context, AffiliateDbContext db,
        AppSettings settings, ILoggerFactory loggerFactory, CancellationToken token)
    {
        AffiliateProgram? program = null;
        if (slug is not null)
        {
            if (!IsSlug(slug))
                return Results.NotFound();
            program = await ActiveProducts(db, settings).SingleOrDefaultAsync(x => x.Slug == slug, token);
            if (program is null || !TryProductDestination(program.DestinationUrl, settings.StoreOrigin, out _))
                return Results.NotFound();
        }
        var destination = settings.StoreOrigin + "/";
        if (program is not null && TryProductDestination(program.DestinationUrl, settings.StoreOrigin, out var url))
            destination = url!;

        if (code is not { Length: >= 5 and <= 20 } || !code.StartsWith("AF", StringComparison.OrdinalIgnoreCase)
            || !code.AsSpan(2).ToArray().All(char.IsAsciiDigit))
            return Results.Redirect(destination);

        var normalized = code.ToUpperInvariant();
        var agent = await db.AgentProfiles.AsNoTracking().Where(x => x.AgentCode == normalized && x.Status == "approved")
            .Select(x => (Guid?)x.Id).SingleOrDefaultAsync(token);
        if (agent is null)
            return Results.Redirect(destination);

        var source = context.Request.Query["utm_campaign"].ToString().Trim();
        var campaign = source.Length is > 0 and <= 80 && source.All(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_')
            ? source : null;
        var referrer = Uri.TryCreate(context.Request.Headers.Referer.ToString(), UriKind.Absolute, out var uri)
            && uri.Scheme is ("https" or "http") && uri.IdnHost.Length <= 253 ? uri.IdnHost : null;
        var click = new ReferralClick { Id = Guid.NewGuid(), AffiliateId = agent.Value, ProgramId = program?.Id,
            Campaign = campaign, ReferrerHost = referrer, CreatedAt = DateTimeOffset.UtcNow };
        db.ReferralClicks.Add(click);
        var cookie = new CookieOptions { Secure = true, HttpOnly = true, SameSite = SameSiteMode.Lax,
            Path = "/", MaxAge = TimeSpan.FromDays(AttributionDays) };
        using var budget = CancellationTokenSource.CreateLinkedTokenSource(token);
        budget.CancelAfter(TimeSpan.FromSeconds(1));
        try
        {
            await db.SaveChangesAsync(budget.Token);
            context.Response.Cookies.Append(AttributionCookie, click.Id.ToString("N"), cookie);
        }
        catch (Exception error) when (!token.IsCancellationRequested
            && error is DbUpdateException or NpgsqlException or OperationCanceledException)
        {
            context.Response.Cookies.Delete(AttributionCookie, cookie);
            loggerFactory.CreateLogger("Affiliate.Referrals").LogWarning("Click persistence failed for an approved agent.");
        }
        return Results.Redirect(destination);
    }

    private static async Task<IResult> Checkout(string slug, HttpContext context, AffiliateDbContext db,
        AppSettings settings, PayhipUrls urls, CancellationToken token)
    {
        if (!IsSlug(slug))
            return Results.NotFound();
        var program = await ActiveProducts(db, settings).SingleOrDefaultAsync(x => x.Slug == slug, token);
        if (program?.PayhipProductUrl is not { } direct || !urls.IsAllowed(direct))
            return Results.NotFound();
        if (!Guid.TryParseExact(context.Request.Cookies[AttributionCookie], "N", out var clickId))
            return Results.Redirect(direct);

        var cutoff = DateTimeOffset.UtcNow.AddDays(-AttributionDays);
        var attribution = await (from click in db.ReferralClicks.AsNoTracking()
                                  join agent in db.AgentProfiles.AsNoTracking() on click.AffiliateId equals agent.Id
                                  join link in db.Links.AsNoTracking() on click.AffiliateId equals link.AffiliateId
                                  where click.Id == clickId && click.CreatedAt >= cutoff && agent.Status == "approved"
                                      && link.ProgramId == program.Id
                                  select new { link.PayhipAffiliateUrl, agent.PayhipAffiliateKey }).SingleOrDefaultAsync(token);
        var affiliateUrl = attribution is null ? null : PayhipAutomation.Resolve(attribution.PayhipAffiliateUrl,
            direct, program.PayhipAutoEligible, attribution.PayhipAffiliateKey);
        return Results.Redirect(affiliateUrl is not null && urls.IsAllowed(affiliateUrl) ? affiliateUrl : direct);
    }

    private static async Task<IResult> Catalogue(AffiliateDbContext db, AppSettings settings, PayhipUrls urls, CancellationToken token)
    {
        var products = await ActiveProducts(db, settings).OrderBy(x => x.Name).ThenBy(x => x.Id)
            .Select(x => new { x.Slug, x.Name, x.Description, x.PriceMinor, x.Currency, x.PhotoId, x.PayhipProductUrl })
            .ToListAsync(token);
        return Results.Ok(products.Where(x => x.PayhipProductUrl is not null && urls.IsAllowed(x.PayhipProductUrl))
            .Select(x => new { x.Slug, x.Name, x.Description, x.PriceMinor, x.Currency,
                PhotoUrl = ProductImages.Url(x.PhotoId, settings) }));
    }

    internal static IQueryable<AffiliateProgram> ActiveProducts(AffiliateDbContext db, AppSettings settings) =>
        db.Programs.AsNoTracking().Where(x => x.IsActive && x.DeletedAt == null && x.Currency == settings.Currency
            && x.Slug != null && x.PayhipProductUrl != null);

    internal static bool IsSlug(string? slug) => slug is { Length: > 0 and <= 120 }
        && char.IsAsciiLetterOrDigit(slug[0]) && char.IsAsciiLetterOrDigit(slug[^1])
        && !slug.Contains("--", StringComparison.Ordinal)
        && slug.All(c => char.IsAsciiLetterLower(c) || char.IsAsciiDigit(c) || c == '-');

    internal static bool TryProductDestination(string? input, string storeOrigin, out string? output)
    {
        output = null;
        if (string.IsNullOrWhiteSpace(input) || input.Length > 2048 || input.Contains('\\'))
            return false;
        var origin = new Uri(storeOrigin);
        if (!Uri.TryCreate(origin, input.Trim(), out var result) || result.GetLeftPart(UriPartial.Authority) != storeOrigin
            || result.UserInfo.Length != 0 || result.AbsolutePath is "/" || result.AbsolutePath.StartsWith("/ref/", StringComparison.OrdinalIgnoreCase)
            || result.AbsolutePath.StartsWith("/affiliate/", StringComparison.OrdinalIgnoreCase) || result.Fragment.Length != 0)
            return false;
        output = result.AbsoluteUri;
        return true;
    }
}
