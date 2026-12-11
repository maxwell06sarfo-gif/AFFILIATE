using Affiliate.Api.Data;

namespace Affiliate.Api;

internal sealed record PublicProductDto(string Slug, string Name, string Description, long PriceMinor,
    string Currency, string? PhotoUrl);

internal static class PublicCatalogEndpoints
{
    internal static void MapPublicCatalogEndpoints(this WebApplication app) =>
        app.MapGet("/api/public/products", List);

    private static async Task<IResult> List(HttpContext context, OfferCache cache, AffiliateDbContext db,
        AppSettings settings, CancellationToken token, int offset = 0)
    {
        if (offset is < 0 or > 100_000)
            return Results.BadRequest();
        var products = await cache.ProgramsAsync(db, settings, token, offset);
        context.Response.Headers.CacheControl = "public, max-age=60";
        return Results.Ok(products.Select(ToPublic).ToArray());
    }

    // Only fields a shopper needs: no ids, destination URLs or Payhip links.
    internal static PublicProductDto ToPublic(ProgramDto product) => new(product.Slug, product.Name,
        product.Description, product.PriceMinor, product.Currency, product.PhotoUrl);
}
