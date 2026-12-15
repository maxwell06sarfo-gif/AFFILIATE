using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Affiliate.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Affiliate.Api;

internal sealed record PayhipItem(string ProductKey, string ProductName, string? Permalink, int Quantity, bool Promoted);

internal sealed record PayhipEvent(string Type, string TransactionId, string Currency, long PriceMinor,
    DateTimeOffset? SoldAt, long AmountRefundedMinor, DateTimeOffset? RefundedAt, IReadOnlyList<PayhipItem> Items);

internal readonly record struct PayhipParse(PayhipEvent? Event, string? Error, bool Unsupported);

internal sealed record CatalogEntry(Guid Id, string PayhipProductUrl);

internal sealed record SaleClassification(Guid? ProgramId, string[] Flags, string Status);

/// <summary>Parses Payhip's documented paid and refunded webhook payloads. Amounts are cents, which equal pesewas for GHS.</summary>
internal static class PayhipPayload
{
    internal const int MaximumItems = 50;
    private const long MaximumAmount = 1_000_000_000_000;

    /// <summary>
    /// Payhip documents the signature as the SHA-256 of the account API key. It is a shared secret rather than a
    /// signature over the body, so it proves the sender knows the key and nothing more. Keep payload bodies out of logs.
    /// </summary>
    public static bool SignatureMatches(string? provided, string? apiKey)
    {
        if (string.IsNullOrWhiteSpace(provided) || string.IsNullOrEmpty(apiKey))
            return false;
        var expected = Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(apiKey)));
        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(provided.Trim().ToLowerInvariant()), Encoding.UTF8.GetBytes(expected));
    }

    public static PayhipParse Parse(JsonElement root)
    {
        if (root.ValueKind != JsonValueKind.Object)
            return Fail("Expected a JSON object.");
        var type = Text(root, "type", 40);
        if (type is not ("paid" or "refunded"))
            return new PayhipParse(null, null, true);

        var id = Text(root, "id", 128);
        if (!ReconciliationEndpoints.ValidReference(id))
            return Fail("The transaction id is missing or invalid.");
        var currency = Text(root, "currency", 3)?.ToUpperInvariant();
        if (currency is not { Length: 3 } || !currency.All(char.IsAsciiLetterUpper))
            return Fail("The currency is missing or invalid.");
        if (!TryAmount(root, "price", out var price))
            return Fail("The price is missing or invalid.");

        long refunded = 0;
        if (type == "refunded" && !TryAmount(root, "amount_refunded", out refunded))
            return Fail("The refunded amount is missing or invalid.");

        if (!root.TryGetProperty("items", out var itemsElement) || itemsElement.ValueKind != JsonValueKind.Array
            || itemsElement.GetArrayLength() > MaximumItems)
            return Fail("The items list is missing or too long.");
        var items = new List<PayhipItem>();
        foreach (var element in itemsElement.EnumerateArray())
        {
            if (element.ValueKind != JsonValueKind.Object)
                return Fail("An item is not an object.");
            var permalink = Text(element, "product_permalink", 2048);
            var key = Text(element, "product_key", 64) ?? KeyFromUrl(permalink);
            if (string.IsNullOrEmpty(key))
                return Fail("An item has no product key.");
            var name = Text(element, "product_name", 400) ?? "";
            items.Add(new PayhipItem(key, name.Length > 200 ? name[..200] : name, permalink, Quantity(element),
                element.TryGetProperty("promoted_by_affiliate", out var promoted) && promoted.ValueKind == JsonValueKind.True));
        }

        var soldAt = UnixTime(root, type == "refunded" ? "date_created" : "date");
        var refundedAt = type == "refunded" ? UnixTime(root, "date_refunded") : null;
        return new PayhipParse(new PayhipEvent(type, id!, currency, price, soldAt, refunded, refundedAt, items), null, false);
    }

    /// <summary>The last path segment of a Payhip product URL, such as RGsF in https://payhip.com/b/RGsF.</summary>
    public static string? KeyFromUrl(string? url)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri))
            return null;
        return uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries).LastOrDefault();
    }

    private static PayhipParse Fail(string error) => new(null, error, false);

    private static string? Text(JsonElement element, string name, int maximum)
    {
        if (!element.TryGetProperty(name, out var value) || value.ValueKind != JsonValueKind.String)
            return null;
        var text = value.GetString()?.Trim();
        return string.IsNullOrEmpty(text) || text.Length > maximum ? null : text;
    }

    private static bool TryAmount(JsonElement element, string name, out long amount)
    {
        amount = 0;
        if (!element.TryGetProperty(name, out var value))
            return false;
        var parsed = value.ValueKind switch
        {
            JsonValueKind.Number => value.TryGetInt64(out amount),
            JsonValueKind.String => long.TryParse(value.GetString(), NumberStyles.None, CultureInfo.InvariantCulture, out amount),
            _ => false
        };
        return parsed && amount is >= 0 and <= MaximumAmount;
    }

    private static int Quantity(JsonElement item)
    {
        if (!item.TryGetProperty("quantity", out var value))
            return 1;
        var parsed = value.ValueKind switch
        {
            JsonValueKind.Number => value.TryGetInt32(out var number) ? number : 1,
            JsonValueKind.String => int.TryParse(value.GetString(), NumberStyles.None, CultureInfo.InvariantCulture, out var number) ? number : 1,
            _ => 1
        };
        return Math.Clamp(parsed, 1, 1000);
    }

    private static DateTimeOffset? UnixTime(JsonElement element, string name)
    {
        if (!element.TryGetProperty(name, out var value) || value.ValueKind != JsonValueKind.Number
            || !value.TryGetInt64(out var seconds) || seconds is < 946_684_800 or > 4_102_444_800)
            return null;
        return DateTimeOffset.FromUnixTimeSeconds(seconds);
    }
}

internal static class PayhipSales
{
    /// <summary>Recorded as the reviewer when the webhook itself holds a commission after a refund.</summary>
    internal static readonly Guid SystemActor = new("00000000-0000-0000-0000-00000000cafe");

    /// <summary>Decides which Smart Cedi product a sale belongs to and which review flags it needs. Pure so it can be tested.</summary>
    internal static SaleClassification Classify(PayhipEvent payhipEvent, IReadOnlyList<CatalogEntry> catalog)
    {
        var keys = catalog.Select(entry => (entry.Id, Key: PayhipPayload.KeyFromUrl(entry.PayhipProductUrl)))
            .Where(entry => entry.Key is not null).ToList();
        Guid? Match(PayhipItem item)
        {
            var ids = keys.Where(entry => entry.Key == item.ProductKey).Select(entry => entry.Id).Take(2).ToArray();
            return ids.Length == 1 ? ids[0] : null;
        }
        var matches = payhipEvent.Items.Select(item => (Item: item, Program: Match(item))).ToList();
        var promoted = payhipEvent.Items.Any(item => item.Promoted);
        var program = matches.FirstOrDefault(match => match.Item.Promoted && match.Program is not null).Program
            ?? matches.FirstOrDefault(match => match.Program is not null).Program;
        if (!promoted)
            return new SaleClassification(program, [], "no_action");

        var flags = new List<string>();
        if (matches.Any(match => match.Item.Promoted && match.Program is null))
            flags.Add("unmapped_product");
        if (payhipEvent.Items.Count > 1)
            flags.Add("multi_item");
        if (payhipEvent.Currency != "GHS")
            flags.Add("currency_mismatch");
        return new SaleClassification(program, flags.ToArray(), "open");
    }

    internal static string[] WithFlag(string[] flags, string flag) =>
        flags.Contains(flag, StringComparer.Ordinal) ? flags : [.. flags, flag];

    // Serialize webhooks and commission imports for the same transaction, even across replicas.
    internal static Task LockAsync(AffiliateDbContext db, string reference, CancellationToken token) =>
        db.Database.ExecuteSqlInterpolatedAsync(
            $"SELECT pg_advisory_xact_lock(hashtextextended({reference.ToLowerInvariant()}, 1))", token);

    public static async Task<string> RecordAsync(AffiliateDbContext db, PayhipEvent payhipEvent, CancellationToken token)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(token);
        await LockAsync(db, payhipEvent.TransactionId, token);
        var result = payhipEvent.Type == "paid" ? await PaidAsync(db, payhipEvent, token) : await RefundedAsync(db, payhipEvent, token);
        await transaction.CommitAsync(token);
        return result;
    }

    private static async Task<string> PaidAsync(AffiliateDbContext db, PayhipEvent payhipEvent, CancellationToken token)
    {
        var now = DateTimeOffset.UtcNow;
        var existing = await Find(db, payhipEvent.TransactionId, token);
        if (existing is not null)
        {
            if (existing.AmountMinor == payhipEvent.PriceMinor && existing.Currency == payhipEvent.Currency
                && existing.PromotedByAffiliate == payhipEvent.Items.Any(item => item.Promoted))
                return "duplicate";
            existing.Flags = WithFlag(existing.Flags, "payload_changed");
            existing.UpdatedAt = now;
            await db.SaveChangesAsync(token);
            return "flagged";
        }

        db.PayhipSales.Add(await NewSaleAsync(db, payhipEvent, payhipEvent.SoldAt ?? now, now, token));
        await db.SaveChangesAsync(token);
        var normalized = payhipEvent.TransactionId.ToLowerInvariant();
        var existingCommission = await db.ManualCommissions.Include(x => x.Link)
            .SingleOrDefaultAsync(x => x.ExternalReference.ToLower() == normalized, token);
        if (existingCommission != null)
            await LinkCommissionAsync(db, existingCommission, existingCommission.Link.ProgramId, token);
        return "recorded";
    }

    private static async Task<string> RefundedAsync(AffiliateDbContext db, PayhipEvent payhipEvent, CancellationToken token)
    {
        var now = DateTimeOffset.UtcNow;
        var sale = await Find(db, payhipEvent.TransactionId, token);
        var created = sale is null;
        if (sale is null)
        {
            sale = await NewSaleAsync(db, payhipEvent, payhipEvent.SoldAt ?? payhipEvent.RefundedAt ?? now, now, token);
            db.PayhipSales.Add(sale);
        }

        if (!created && sale.RefundedAt.HasValue && sale.RefundedMinor >= payhipEvent.AmountRefundedMinor)
            return "duplicate";
        var full = payhipEvent.AmountRefundedMinor >= payhipEvent.PriceMinor;
        sale.RefundedMinor = Math.Max(sale.RefundedMinor, payhipEvent.AmountRefundedMinor);
        sale.RefundedAt = payhipEvent.RefundedAt ?? now;
        sale.UpdatedAt = now;
        sale.Flags = WithFlag(sale.Flags.Where(flag => flag is not ("refunded" or "partial_refund")).ToArray(),
            full ? "refunded" : "partial_refund");

        var normalized = payhipEvent.TransactionId.ToLowerInvariant();
        var commission = await db.ManualCommissions.AsNoTracking().Where(x => x.ExternalReference.ToLower() == normalized)
            .Select(x => new { x.Id, x.Status, x.PayoutId }).SingleOrDefaultAsync(token);
        if (commission is not null)
        {
            if (sale.CommissionId is null)
            {
                sale.CommissionId = commission.Id;
                sale.Status = "matched";
            }
            // A refund only ever moves a commission toward review. Paying anyone stays a manual administrator action.
            var reason = full ? "Payhip reported a full refund. Review before payout."
                : "Payhip reported a partial refund. Review before payout.";
            var held = await db.ManualCommissions.Where(x => x.Id == commission.Id && x.PayoutId == null
                    && (x.Status == "pending" || x.Status == "verified" || x.Status == "approved"))
                .ExecuteUpdateAsync(set => set.SetProperty(x => x.Status, "held").SetProperty(x => x.HoldReason, reason)
                    .SetProperty(x => x.UpdatedAt, now).SetProperty(x => x.UpdatedBy, SystemActor), token);
            if (held == 1)
                db.OutboxMessages.Add(ReconciliationEndpoints.Outbox("commission.reviewed.v1",
                    new { CommissionId = commission.Id, Status = "held", OccurredAt = now }, now));
            else if (commission.Status != "held")
                sale.Flags = WithFlag(sale.Flags, "refund_after_payout");
        }

        await db.SaveChangesAsync(token);
        return created ? "recorded_refund" : "refund_applied";
    }

    private static async Task<PayhipSale> NewSaleAsync(AffiliateDbContext db, PayhipEvent payhipEvent,
        DateTimeOffset soldAt, DateTimeOffset now, CancellationToken token)
    {
        var catalog = (await db.Programs.AsNoTracking()
            .Where(x => x.DeletedAt == null && x.Currency == "GHS" && x.PayhipProductUrl != null)
            .Select(x => new { x.Id, x.PayhipProductUrl }).ToListAsync(token))
            .Select(x => new CatalogEntry(x.Id, x.PayhipProductUrl!)).ToList();
        var result = Classify(payhipEvent, catalog);
        return new PayhipSale
        {
            Id = Guid.NewGuid(),
            TransactionId = payhipEvent.TransactionId,
            ProgramId = result.ProgramId,
            Status = result.Status,
            Flags = result.Flags,
            AmountMinor = payhipEvent.PriceMinor,
            Currency = payhipEvent.Currency,
            PromotedByAffiliate = payhipEvent.Items.Any(item => item.Promoted),
            ItemCount = payhipEvent.Items.Count,
            Items = JsonSerializer.Serialize(payhipEvent.Items.Select(item => new
            {
                ProductKey = item.ProductKey, ProductName = item.ProductName, item.Quantity, Promoted = item.Promoted
            }), JsonSerializerOptions.Web),
            SoldAt = soldAt,
            ReceivedAt = now,
            UpdatedAt = now
        };
    }

    private static Task<PayhipSale?> Find(AffiliateDbContext db, string transactionId, CancellationToken token)
    {
        var normalized = transactionId.ToLowerInvariant();
        return db.PayhipSales.SingleOrDefaultAsync(x => x.TransactionId.ToLower() == normalized, token);
    }

    /// <summary>
    /// Called after a commission is recorded by hand or in bulk. Links the Payhip sale with the same transaction
    /// reference, flags disagreements for review, and holds the commission if Payhip already reported a refund.
    /// </summary>
    internal static async Task LinkCommissionAsync(AffiliateDbContext db, ManualCommission commission, Guid programId,
        CancellationToken token)
    {
        var normalized = commission.ExternalReference.ToLowerInvariant();
        var sale = await db.PayhipSales.SingleOrDefaultAsync(x => x.TransactionId.ToLower() == normalized
            && x.CommissionId == null, token);
        if (sale is null)
            return;
        sale.CommissionId = commission.Id;
        sale.Status = "matched";
        sale.UpdatedAt = DateTimeOffset.UtcNow;
        if (sale.ProgramId is { } saleProgram && saleProgram != programId)
            sale.Flags = WithFlag(sale.Flags, "product_mismatch");
        if (commission.AmountMinor > sale.AmountMinor)
            sale.Flags = WithFlag(sale.Flags, "amount_exceeds_sale");
        if (!sale.PromotedByAffiliate)
            sale.Flags = WithFlag(sale.Flags, "affiliate_unconfirmed");
        if (sale.Flags.Length > 0 && commission.Status is "pending" or "approved" or "verified")
        {
            await db.ManualCommissions.Where(x => x.Id == commission.Id && x.PayoutId == null)
                .ExecuteUpdateAsync(set => set.SetProperty(x => x.Status, "held")
                    .SetProperty(x => x.HoldReason, "Review Payhip sale: " + string.Join(", ", sale.Flags))
                    .SetProperty(x => x.UpdatedAt, sale.UpdatedAt)
                    .SetProperty(x => x.UpdatedBy, SystemActor), token);
            await db.Entry(commission).ReloadAsync(token);
        }
        await db.SaveChangesAsync(token);
    }
}
