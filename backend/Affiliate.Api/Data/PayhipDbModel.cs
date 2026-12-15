using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Affiliate.Api.Data;

internal static class PayhipDbModel
{
    public static void Configure(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<PayhipSale>(entity =>
        {
            entity.ToTable("payhip_sales", table =>
            {
                table.HasCheckConstraint("payhip_sales_status_valid", "status in ('no_action','open','matched','dismissed')");
                table.HasCheckConstraint("payhip_sales_amounts_valid", "amount_minor >= 0 and refunded_minor >= 0");
                table.HasCheckConstraint("payhip_sales_currency_valid", "currency ~ '^[A-Z]{3}$'");
                table.HasCheckConstraint("payhip_sales_matched_has_commission", "status <> 'matched' or commission_id is not null");
            });
            entity.Property(x => x.TransactionId).HasMaxLength(128);
            entity.Property(x => x.Status).HasMaxLength(20);
            entity.Property(x => x.Currency).HasMaxLength(3);
            entity.Property(x => x.ReviewNote).HasMaxLength(400);
            entity.Property(x => x.Items).HasColumnType("jsonb");
            entity.Property(x => x.Flags).HasColumnType("text[]");
            entity.HasIndex(x => new { x.Status, x.SoldAt, x.Id });
            entity.HasIndex(x => x.ProgramId);
            entity.HasIndex(x => x.CommissionId).IsUnique().HasFilter("commission_id is not null");
            entity.HasOne<AffiliateProgram>().WithMany().HasForeignKey(x => x.ProgramId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne<ManualCommission>().WithMany().HasForeignKey(x => x.CommissionId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}

internal static class PayhipSchemaSecurity
{
    /// <summary>Gives the new table the same API-only access model as the other Hub tables.</summary>
    internal static void ProtectSalesTable(MigrationBuilder migration)
    {
        migration.Sql("""
            CREATE UNIQUE INDEX payhip_sales_transaction_unique ON affiliate.payhip_sales (lower(transaction_id));

            ALTER TABLE affiliate.payhip_sales ENABLE ROW LEVEL SECURITY;

            DO $payhip_privileges$
            DECLARE
                browser_role text;
            BEGIN
                REVOKE ALL ON TABLE affiliate.payhip_sales FROM PUBLIC;
                FOREACH browser_role IN ARRAY ARRAY['anon', 'authenticated', 'service_role']
                LOOP
                    IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = browser_role) THEN
                        EXECUTE format('REVOKE ALL ON TABLE affiliate.payhip_sales FROM %I', browser_role);
                    END IF;
                END LOOP;

                IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'affiliate_runtime') THEN
                    RETURN;
                END IF;

                GRANT SELECT, INSERT, UPDATE ON affiliate.payhip_sales TO affiliate_runtime;
                CREATE POLICY backend_access ON affiliate.payhip_sales TO affiliate_runtime USING (true) WITH CHECK (true);
            END $payhip_privileges$;
            """);
    }
}
