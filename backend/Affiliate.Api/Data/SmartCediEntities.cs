namespace Affiliate.Api.Data;

public sealed class AgentProfile
{
    [System.Text.Json.Serialization.JsonIgnore]
    public string? PayhipAffiliateKey { get; set; }
    public Guid Id { get; set; }
    public string AgentCode { get; set; } = "";
    public string DisplayName { get; set; } = "";
    public string? PayoutPreference { get; set; }
    public string Status { get; set; } = "pending";
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? ReviewedAt { get; set; }
    public Guid? ReviewedBy { get; set; }
}

public sealed class ReferralClick
{
    public Guid Id { get; set; }
    public Guid AffiliateId { get; set; }
    public Guid? ProgramId { get; set; }
    public string? Campaign { get; set; }
    public string? ReferrerHost { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}

public sealed class ManualCommission
{
    public Guid Id { get; set; }
    public Guid LinkId { get; set; }
    public Guid AffiliateId { get; set; }
    public Guid? PayoutId { get; set; }
    public Guid? ReferralClickId { get; set; }
    public string ExternalReference { get; set; } = "";
    public string Status { get; set; } = "pending";
    public string? HoldReason { get; set; }
    public long AmountMinor { get; set; }
    public string Currency { get; set; } = "GHS";
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public DateTimeOffset? ReportedAt { get; set; }
    public Guid CreatedBy { get; set; }
    public Guid UpdatedBy { get; set; }

    public AffiliateLink Link { get; set; } = null!;
    public Payout? Payout { get; set; }
}

public sealed class Payout
{
    public Guid Id { get; set; }
    public Guid AffiliateId { get; set; }
    public string Reference { get; set; } = "";
    public long AmountMinor { get; set; }
    public string Currency { get; set; } = "GHS";
    public DateTimeOffset PaidAt { get; set; }
    public Guid RecordedBy { get; set; }
    public string? MobileMoneyNetwork { get; set; }
    public string? RecipientLastFour { get; set; }
}

public sealed class HubResource
{
    public Guid Id { get; set; }
    public Guid AgentId { get; set; }
    public string Kind { get; set; } = "";
    public string Title { get; set; } = "";
    public string Body { get; set; } = "";
    public string Status { get; set; } = "";
    public bool IsAdmin { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
