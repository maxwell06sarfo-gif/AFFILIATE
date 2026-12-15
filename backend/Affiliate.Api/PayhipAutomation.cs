using Affiliate.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Affiliate.Api;

internal static class PayhipAutomation
{
    internal static bool TryProduct(string? url, out string code)
    {
        code = "";
        if (!TryParts(url, out var parts) || parts.Length != 2)
            return false;
        code = parts[1];
        return true;
    }

    internal static bool TryAffiliate(string? url, out string product, out string key)
    {
        product = key = "";
        if (!TryParts(url, out var parts) || parts.Length != 3)
            return false;
        product = parts[1];
        key = parts[2];
        return true;
    }

    internal static string? Resolve(string? manual, string? productUrl, bool eligible, string? key) =>
        manual ?? (eligible && ValidSegment(key) && TryProduct(productUrl, out var product)
            ? $"https://payhip.com/b/{product}/{key}"
            : null);

    // Serialize configuration writes so an agent and product added concurrently are linked.
    internal static Task LockAsync(AffiliateDbContext db, CancellationToken token) =>
        db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(138028731, 102671891)", token);

    // Rows hold stable reconciliation IDs. The effective URL is always derived at read time.
    internal static Task EnsureLinksAsync(AffiliateDbContext db, Guid? affiliateId, Guid? programId, CancellationToken token) =>
        db.Database.ExecuteSqlAsync($"""
            INSERT INTO affiliate.links (id, affiliate_id, program_id, code, created_at)
            SELECT gen_random_uuid(), agent.id, program.id, replace(gen_random_uuid()::text, '-', ''), now()
            FROM affiliate.agent_profiles agent
            CROSS JOIN affiliate.programs program
            WHERE agent.payhip_affiliate_key IS NOT NULL
                AND program.payhip_auto_eligible AND program.is_active AND program.deleted_at IS NULL
                AND ({affiliateId}::uuid IS NULL OR agent.id = {affiliateId})
                AND ({programId}::uuid IS NULL OR program.id = {programId})
            ON CONFLICT (affiliate_id, program_id) DO NOTHING
            """, token);

    private static bool TryParts(string? url, out string[] parts)
    {
        parts = [];
        if (url is null || url.Contains('%') || url.Contains('\\') || !Uri.TryCreate(url, UriKind.Absolute, out var uri)
            || uri.Scheme != "https" || !uri.IsDefaultPort || uri.UserInfo.Length != 0
            || uri.IdnHost is not ("payhip.com" or "www.payhip.com") || uri.Query.Length != 0 || uri.Fragment.Length != 0)
            return false;
        parts = uri.AbsolutePath.TrimEnd('/').Split('/');
        parts = parts[1..];
        return parts.Length >= 2 && parts[0] == "b" && parts.Skip(1).All(ValidSegment)
            && (uri.AbsolutePath == "/" + string.Join("/", parts) || uri.AbsolutePath == "/" + string.Join("/", parts) + "/");
    }

    private static bool ValidSegment(string? value) => value is { Length: > 0 and <= 64 } && value.All(char.IsAsciiLetterOrDigit);
}
