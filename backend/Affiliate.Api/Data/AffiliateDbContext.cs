using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace Affiliate.Api.Data;

public sealed class AffiliateDbContext(DbContextOptions<AffiliateDbContext> options) : DbContext(options)
{
    public DbSet<AffiliateProgram> Programs => Set<AffiliateProgram>();
    public DbSet<ProductImage> ProductImages => Set<ProductImage>();
    public DbSet<AffiliateLink> Links => Set<AffiliateLink>();
    public DbSet<AffiliateClick> Clicks => Set<AffiliateClick>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<Commission> Commissions => Set<Commission>();
    public DbSet<OutboxMessage> OutboxMessages => Set<OutboxMessage>();
    public DbSet<AgentProfile> AgentProfiles => Set<AgentProfile>();
    public DbSet<ReferralClick> ReferralClicks => Set<ReferralClick>();
    public DbSet<ManualCommission> ManualCommissions => Set<ManualCommission>();
    public DbSet<Payout> Payouts => Set<Payout>();
    public DbSet<HubResource> HubResources => Set<HubResource>();
    public DbSet<PayhipSale> PayhipSales => Set<PayhipSale>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema("affiliate");

        modelBuilder.Entity<AffiliateProgram>(entity =>
        {
            entity.ToTable("programs", table =>
            {
                table.HasCheckConstraint("programs_price_positive", "price_minor > 0");
                table.HasCheckConstraint("programs_commission_bps_valid", "commission_bps between 0 and 10000");
                table.HasCheckConstraint("programs_currency_valid", "currency ~ '^[A-Z]{3}$'");
                table.HasCheckConstraint("programs_slug_valid", "slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'");
                table.HasCheckConstraint("programs_deleted_inactive", "deleted_at is null or not is_active");
            });
            entity.Property(x => x.Name).HasMaxLength(160);
            entity.Property(x => x.Description).HasMaxLength(2000);
            entity.Property(x => x.DestinationUrl).HasMaxLength(2048);
            entity.Property(x => x.Currency).HasMaxLength(3);
            entity.Property(x => x.Slug).HasMaxLength(120);
            entity.Property(x => x.PayhipProductUrl).HasMaxLength(2048);
            entity.Property(x => x.DeletedAt).IsConcurrencyToken();
            entity.HasIndex(x => new { x.CreatedAt, x.Id }).HasFilter("is_active");
            entity.HasIndex(x => x.Slug).IsUnique().HasFilter("slug is not null");
            entity.HasOne(x => x.Photo).WithMany().HasForeignKey(x => x.PhotoId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<ProductImage>(entity =>
        {
            entity.ToTable("product_images", table =>
            {
                table.HasCheckConstraint("product_images_type_valid", "content_type in ('image/jpeg', 'image/png', 'image/webp')");
                table.HasCheckConstraint("product_images_size_valid", "octet_length(content) between 1 and 2097152");
            });
            entity.Property(x => x.ContentType).HasMaxLength(32);
            entity.HasIndex(x => x.CreatedAt);
        });

        modelBuilder.Entity<AffiliateLink>(entity =>
        {
            entity.ToTable("links");
            entity.Property(x => x.Code).HasMaxLength(64);
            entity.Property(x => x.PayhipAffiliateUrl).HasMaxLength(2048);
            entity.HasAlternateKey(x => new { x.Id, x.AffiliateId });
            entity.HasIndex(x => x.Code).IsUnique();
            entity.HasIndex(x => x.ProgramId);
            entity.HasIndex(x => new { x.AffiliateId, x.ProgramId }).IsUnique();
            entity.HasIndex(x => new { x.ProgramId, x.PayhipAffiliateUrl }).IsUnique()
                .HasFilter("payhip_affiliate_url is not null");
            entity.HasIndex(x => new { x.AffiliateId, x.CreatedAt, x.Id });
            entity.HasOne(x => x.Program).WithMany().HasForeignKey(x => x.ProgramId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<AffiliateClick>(entity =>
        {
            entity.ToTable("clicks");
            entity.HasIndex(x => new { x.LinkId, x.CreatedAt });
            entity.HasOne(x => x.Link).WithMany().HasForeignKey(x => x.LinkId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Payment>(entity =>
        {
            entity.ToTable("payments", table =>
            {
                table.HasCheckConstraint("payments_amount_positive", "amount_minor > 0");
                table.HasCheckConstraint("payments_commission_bps_valid", "commission_bps between 0 and 10000");
                table.HasCheckConstraint("payments_currency_valid", "currency ~ '^[A-Z]{3}$'");
            });
            entity.Property(x => x.Reference).HasMaxLength(128);
            entity.Property(x => x.Status).HasMaxLength(32);
            entity.Property(x => x.Currency).HasMaxLength(3);
            entity.HasIndex(x => x.Reference).IsUnique();
            entity.HasIndex(x => new { x.LinkId, x.Status, x.CreatedAt });
            entity.HasOne(x => x.Link).WithMany().HasForeignKey(x => x.LinkId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Commission>(entity =>
        {
            entity.ToTable("commissions", table =>
            {
                table.HasCheckConstraint("commissions_amount_nonnegative", "amount_minor >= 0");
                table.HasCheckConstraint("commissions_currency_valid", "currency ~ '^[A-Z]{3}$'");
            });
            entity.Property(x => x.Currency).HasMaxLength(3);
            entity.HasIndex(x => x.PaymentId).IsUnique();
            entity.HasIndex(x => new { x.AffiliateId, x.CreatedAt, x.Id });
            entity.HasOne(x => x.Payment).WithMany().HasForeignKey(x => x.PaymentId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<OutboxMessage>(entity =>
        {
            entity.ToTable("outbox_messages", table =>
            {
                table.HasCheckConstraint("outbox_attempts_nonnegative", "attempts >= 0");
                table.HasCheckConstraint("outbox_lease_complete", "(lease_id is null) = (lease_until is null)");
            });
            entity.Property(x => x.Type).HasMaxLength(100);
            entity.Property(x => x.Payload).HasColumnType("jsonb");
            entity.Property(x => x.LastError).HasMaxLength(400);
            entity.HasIndex(x => new { x.AvailableAt, x.Id }).HasFilter("published_at is null");
            entity.HasIndex(x => x.PublishedAt).HasFilter("published_at is not null");
        });

        SmartCediDbModel.Configure(modelBuilder);
        PayhipDbModel.Configure(modelBuilder);

        foreach (var entity in modelBuilder.Model.GetEntityTypes())
        {
            foreach (var property in entity.GetProperties())
            {
                property.SetColumnName(JsonNamingPolicy.SnakeCaseLower.ConvertName(property.Name));
            }
        }
    }
}
