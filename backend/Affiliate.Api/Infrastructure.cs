using Affiliate.Api.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;

namespace Affiliate.Api;

internal sealed record AppSettings(string FrontendOrigin, string ApiOrigin, string Currency, string StoreOrigin);

internal sealed class DatabaseReadiness(IServiceScopeFactory scopeFactory) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken token)
    {
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(token);
        timeout.CancelAfter(TimeSpan.FromSeconds(2));
        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AffiliateDbContext>();
        var reachable = await db.Database.CanConnectAsync(timeout.Token);
        return reachable ? HealthCheckResult.Healthy() : HealthCheckResult.Unhealthy();
    }
}

internal sealed class SupabaseSigningKeys(string issuer) : IConfigurationManager<OpenIdConnectConfiguration>
{
    private static readonly HttpClient Http = new(new SocketsHttpHandler { AllowAutoRedirect = false })
    {
        Timeout = TimeSpan.FromSeconds(3),
        MaxResponseContentBufferSize = 64 * 1024
    };
    private readonly Microsoft.IdentityModel.Protocols.ConfigurationManager<OpenIdConnectConfiguration> _manager = new(
        $"{issuer}/.well-known/jwks.json", new JwksRetriever(issuer),
        new HttpDocumentRetriever(Http) { RequireHttps = issuer.StartsWith("https://", StringComparison.Ordinal) })
    {
        AutomaticRefreshInterval = TimeSpan.FromMinutes(5),
        RefreshInterval = TimeSpan.FromSeconds(30)
    };

    public Task<OpenIdConnectConfiguration> GetConfigurationAsync(CancellationToken cancel) =>
        _manager.GetConfigurationAsync(cancel);

    public void RequestRefresh() => _manager.RequestRefresh();

    private sealed class JwksRetriever(string expectedIssuer) : IConfigurationRetriever<OpenIdConnectConfiguration>
    {
        public async Task<OpenIdConnectConfiguration> GetConfigurationAsync(string address,
            IDocumentRetriever retriever, CancellationToken token)
        {
            var document = await retriever.GetDocumentAsync(address, token);
            var keySet = new JsonWebKeySet(document);
            var result = new OpenIdConnectConfiguration { Issuer = expectedIssuer };
            foreach (var key in keySet.GetSigningKeys())
                result.SigningKeys.Add(key);
            if (result.SigningKeys.Count == 0)
                throw new InvalidOperationException("The project must publish asymmetric JWT signing keys.");
            return result;
        }
    }
}

internal sealed class OfferCache : IDisposable
{
    private readonly MemoryCache _cache = new(new MemoryCacheOptions { SizeLimit = 4_096 });
    private long _revision;

    public async Task<ProgramDto[]> ProgramsAsync(AffiliateDbContext db, AppSettings settings, CancellationToken token, int offset)
    {
        var key = $"catalog:{Volatile.Read(ref _revision)}:{offset}";
        if (_cache.TryGetValue(key, out ProgramDto[]? catalog) && catalog is not null)
        {
            if (catalog.Length == 0)
                return catalog;
            // Validate visibility on the primary so a different API replica cannot serve a deleted product.
            var ids = catalog.Select(product => product.Id).ToArray();
            var visible = await ReferralEndpoints.ActiveProducts(db, settings)
                .CountAsync(product => ids.Contains(product.Id), token);
            if (visible == catalog.Length)
                return catalog;
        }
        var entries = await ReferralEndpoints.ActiveProducts(db, settings)
            .OrderBy(x => x.Name).ThenBy(x => x.Id).Skip(offset).Take(200)
            .Select(x => new { x.Id, x.Name, x.Description, x.DestinationUrl, x.Slug, x.PriceMinor, x.Currency, x.PhotoId }).ToArrayAsync(token);
        catalog = entries.Select(x => new ProgramDto(x.Id, x.Name, x.Description, x.DestinationUrl, x.Slug!,
            x.PriceMinor, x.Currency, ProductImages.Url(x.PhotoId, settings))).ToArray();
        _cache.Set(key, catalog,
            new MemoryCacheEntryOptions { Size = 32, AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(30) });
        return catalog;
    }

    public void Invalidate() => Interlocked.Increment(ref _revision);

    public void Dispose() => _cache.Dispose();
}

internal sealed record ProgramDto(Guid Id, string Name, string Description, string DestinationUrl,
    string Slug, long PriceMinor, string Currency, string? PhotoUrl, bool HasPayhipMapping = false);

