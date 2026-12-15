namespace Affiliate.Api.Data;

public sealed class AffiliateProgram
{
    public bool PayhipAutoEligible { get; set; }
    public DateTimeOffset? DeletedAt { get; set; }
    public Guid Id { get; set; }
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public string DestinationUrl { get; set; } = "";
    public string Currency { get; set; } = "";
    public long PriceMinor { get; set; }
    public int CommissionBps { get; set; }
    public bool IsActive { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public string? Slug { get; set; }
    public string? PayhipProductUrl { get; set; }
    public Guid? PhotoId { get; set; }
    public ProductImage? Photo { get; set; }
}

public sealed class ProductImage
{
    public Guid Id { get; set; }
    public string ContentType { get; set; } = "";
    public byte[] Content { get; set; } = [];
    public DateTimeOffset CreatedAt { get; set; }
}

public sealed class AffiliateLink
{
    public Guid Id { get; set; }
    public Guid ProgramId { get; set; }
    public Guid AffiliateId { get; set; }
    public string Code { get; set; } = "";
    public string? PayhipAffiliateUrl { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public AffiliateProgram Program { get; set; } = null!;
}

public sealed class AffiliateClick
{
    public Guid Id { get; set; }
    public Guid LinkId { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public AffiliateLink Link { get; set; } = null!;
}

public sealed class Payment
{
    public Guid Id { get; set; }
    public Guid LinkId { get; set; }
    public string Reference { get; set; } = "";
    public string Status { get; set; } = "";
    public string Currency { get; set; } = "";
    public long AmountMinor { get; set; }
    public int CommissionBps { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? PaidAt { get; set; }
    public AffiliateLink Link { get; set; } = null!;
}

public sealed class Commission
{
    public Guid Id { get; set; }
    public Guid PaymentId { get; set; }
    public Guid AffiliateId { get; set; }
    public string Currency { get; set; } = "";
    public long AmountMinor { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public Payment Payment { get; set; } = null!;
}

public sealed class OutboxMessage
{
    public Guid Id { get; set; }
    public string Type { get; set; } = "";
    public string Payload { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset AvailableAt { get; set; }
    public DateTimeOffset? PublishedAt { get; set; }
    public DateTimeOffset? LeaseUntil { get; set; }
    public Guid? LeaseId { get; set; }
    public int Attempts { get; set; }
    public string? LastError { get; set; }
}
