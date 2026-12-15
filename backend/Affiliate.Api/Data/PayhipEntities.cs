namespace Affiliate.Api.Data;

/// <summary>
/// One Payhip transaction as reported by the paid and refunded webhooks. Payhip does not say which affiliate
/// earned a sale or what commission it pays, so a sale never creates money records on its own: an administrator
/// links it to a commission (or a commission recorded by hand or in bulk links itself by transaction reference).
/// Buyer details such as email and IP address are deliberately not stored.
/// </summary>
public sealed class PayhipSale
{
    public Guid Id { get; set; }
    /// <summary>Payhip's transaction id. Unique ignoring case.</summary>
    public string TransactionId { get; set; } = "";
    public Guid? ProgramId { get; set; }
    public Guid? CommissionId { get; set; }
    /// <summary>no_action (not affiliate-promoted), open (needs an agent and commission), matched, or dismissed.</summary>
    public string Status { get; set; } = "open";
    public string[] Flags { get; set; } = [];
    public long AmountMinor { get; set; }
    public string Currency { get; set; } = "";
    public bool PromotedByAffiliate { get; set; }
    public int ItemCount { get; set; }
    /// <summary>jsonb array of { productKey, productName, quantity, promoted }.</summary>
    public string Items { get; set; } = "[]";
    public long RefundedMinor { get; set; }
    public DateTimeOffset? RefundedAt { get; set; }
    public DateTimeOffset SoldAt { get; set; }
    public DateTimeOffset ReceivedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public Guid? ReviewedBy { get; set; }
    public DateTimeOffset? ReviewedAt { get; set; }
    public string? ReviewNote { get; set; }
}
