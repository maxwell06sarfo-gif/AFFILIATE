using Microsoft.EntityFrameworkCore;

namespace Affiliate.Api.Data;

internal static class SmartCediDbModel
{
    public static void Configure(ModelBuilder modelBuilder)
    {
        modelBuilder.HasSequence<long>("agent_code_sequence", "affiliate")
            .HasMax(999_999_999_999_999_999L);

        modelBuilder.Entity<AgentProfile>(entity =>
        {
            entity.ToTable("agent_profiles", table =>
            {
                table.HasCheckConstraint("agent_profiles_code_valid", "agent_code ~ '^AF[0-9]{3,18}$'");
                table.HasCheckConstraint("agent_profiles_status_valid", "status in ('pending','approved','rejected','suspended')");
                table.HasCheckConstraint("agent_profiles_review_complete", "(reviewed_at is null) = (reviewed_by is null)");
            });
            entity.Property(x => x.Id).ValueGeneratedNever();
            entity.Property(x => x.AgentCode).HasMaxLength(20).HasSentinel("")
                .HasDefaultValueSql("'AF' || to_char(nextval('affiliate.agent_code_sequence'), 'FM999999999999999000')");
            entity.Property(x => x.DisplayName).HasMaxLength(160);
            entity.Property(x => x.Status).HasMaxLength(20);
            entity.Property(x => x.PayoutPreference).HasMaxLength(40);
            entity.HasIndex(x => x.AgentCode).IsUnique();
            entity.Property(x => x.PayhipAffiliateKey).HasMaxLength(64);
            entity.HasIndex(x => x.PayhipAffiliateKey).IsUnique().HasFilter("payhip_affiliate_key is not null");
            entity.HasIndex(x => new { x.Status, x.CreatedAt, x.Id });
        });

        modelBuilder.Entity<ReferralClick>(entity =>
        {
            entity.ToTable("referral_clicks");
            entity.Property(x => x.Campaign).HasMaxLength(100);
            entity.Property(x => x.ReferrerHost).HasMaxLength(253);
            entity.HasAlternateKey(x => new { x.Id, x.AffiliateId });
            entity.HasIndex(x => new { x.AffiliateId, x.CreatedAt });
            entity.HasOne<AgentProfile>().WithMany().HasForeignKey(x => x.AffiliateId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne<AffiliateProgram>().WithMany().HasForeignKey(x => x.ProgramId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Payout>(entity =>
        {
            entity.ToTable("payouts", table =>
            {
                table.HasCheckConstraint("payouts_amount_positive", "amount_minor > 0");
                table.HasCheckConstraint("payouts_currency_valid", "currency = 'GHS'");
                table.HasCheckConstraint("payouts_recipient_valid", "recipient_last_four ~ '^[0-9]{4}$'");
            });
            entity.Property(x => x.Reference).HasMaxLength(128);
            entity.Property(x => x.Currency).HasMaxLength(3);
            entity.Property(x => x.MobileMoneyNetwork).HasMaxLength(40);
            entity.Property(x => x.RecipientLastFour).HasMaxLength(4);
            entity.HasAlternateKey(x => new { x.Id, x.AffiliateId });
            entity.HasIndex(x => new { x.AffiliateId, x.PaidAt, x.Id });
            entity.HasOne<AgentProfile>().WithMany().HasForeignKey(x => x.AffiliateId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<ManualCommission>(entity =>
        {
            entity.ToTable("manual_commissions", table =>
            {
                table.HasCheckConstraint("manual_commissions_currency_valid", "currency = 'GHS'");
                table.HasCheckConstraint("manual_commissions_amount_positive", "amount_minor > 0");
                table.HasCheckConstraint("manual_commissions_status_valid", "status in ('pending','verified','approved','paid','held')");
                table.HasCheckConstraint("manual_commissions_payout_complete", "(status = 'paid') = (payout_id is not null)");
            });
            entity.Property(x => x.ExternalReference).HasMaxLength(128);
            entity.Property(x => x.Status).HasMaxLength(20);
            entity.Property(x => x.Currency).HasMaxLength(3);
            entity.Property(x => x.HoldReason).HasMaxLength(400);
            entity.HasIndex(x => new { x.AffiliateId, x.Status, x.CreatedAt });
            entity.HasIndex(x => new { x.Status, x.CreatedAt, x.Id });
            entity.HasOne(x => x.Link).WithMany().HasForeignKey(x => new { x.LinkId, x.AffiliateId })
                .HasPrincipalKey(x => new { x.Id, x.AffiliateId }).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Payout).WithMany().HasForeignKey(x => new { x.PayoutId, x.AffiliateId })
                .HasPrincipalKey(x => new { x.Id, x.AffiliateId }).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne<ReferralClick>().WithMany().HasForeignKey(x => new { x.ReferralClickId, x.AffiliateId })
                .HasPrincipalKey(x => new { x.Id, x.AffiliateId }).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne<AgentProfile>().WithMany().HasForeignKey(x => x.AffiliateId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<HubResource>(entity =>
        {
            entity.ToTable("hub_resources", table =>
            {
                table.HasCheckConstraint("hub_resources_kind_valid", "kind in ('plan','followup','content','message')");
            });
            entity.Property(x => x.Kind).HasMaxLength(20);
            entity.Property(x => x.Title).HasMaxLength(160);
            entity.Property(x => x.Body).HasMaxLength(2000);
            entity.Property(x => x.Status).HasMaxLength(30);
            entity.HasIndex(x => new { x.AgentId, x.Kind, x.UpdatedAt, x.Id });
            entity.HasOne<AgentProfile>().WithMany().HasForeignKey(x => x.AgentId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
