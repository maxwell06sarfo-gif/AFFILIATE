using System.Text.Json;
using Affiliate.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Affiliate.Api;

internal static class PayhipInbox
{
    public static void MapPayhipInbox(this WebApplication app)
    {
        var key = app.Configuration["Payhip:ApiKey"];
        app.MapPost("/api/payhip/webhook", async (JsonElement payload, AffiliateDbContext db, CancellationToken token) =>
        {
            if (string.IsNullOrWhiteSpace(key)) return Results.StatusCode(503);
            if (payload.ValueKind != JsonValueKind.Object || !payload.TryGetProperty("signature", out var signature)
                || signature.ValueKind != JsonValueKind.String || !PayhipPayload.SignatureMatches(signature.GetString(), key))
                return Results.Unauthorized();
            var parsed = PayhipPayload.Parse(payload);
            if (parsed.Unsupported) return Results.Ok();
            if (parsed.Event is not { } sale) return Results.BadRequest();
            await PayhipSales.RecordAsync(db, sale, token);
            return Results.Ok();
        }).AllowAnonymous().RequireRateLimiting("affiliate").WithMetadata(new RequestSizeLimitAttribute(262144));

        app.MapGet("/api/admin/payhip/inbox", async (AffiliateDbContext db, CancellationToken token, int offset = 0) =>
        {
            if (offset < 0) return Results.BadRequest();
            var rows = await db.PayhipSales.AsNoTracking()
                .Where(x => x.Status == "open" || x.Flags.Length > 0)
                .OrderByDescending(x => x.UpdatedAt).ThenBy(x => x.Id)
                .Skip(offset).Take(50)
                .Select(x => new { x.TransactionId, x.SoldAt, x.Status, x.Flags,
                    Product = db.Programs.Where(p => p.Id == x.ProgramId).Select(p => p.Name).FirstOrDefault() })
                .ToListAsync(token);
            return Results.Ok(new { configured = !string.IsNullOrWhiteSpace(key), rows });
        }).RequireAuthorization("admin").RequireRateLimiting("affiliate");
    }
}
