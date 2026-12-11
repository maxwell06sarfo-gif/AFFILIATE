using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Affiliate.Api.Data.Migrations;

[DbContext(typeof(AffiliateDbContext))]
[Migration("20261211000000_InitialAffiliateSchema")]
public sealed class InitialAffiliateSchema : Migration
{
    protected override void BuildTargetModel(ModelBuilder modelBuilder) => InitialAffiliateModel.Build(modelBuilder);

    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.EnsureSchema("affiliate");
        migrationBuilder.Sql("""
            CREATE TABLE affiliate.product_images (
                id uuid NOT NULL CONSTRAINT "PK_product_images" PRIMARY KEY,
                content_type varchar(32) NOT NULL,
                content bytea NOT NULL,
                created_at timestamptz NOT NULL,
                CONSTRAINT product_images_type_valid CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
                CONSTRAINT product_images_size_valid CHECK (octet_length(content) BETWEEN 1 AND 2097152)
            );

            CREATE TABLE affiliate.programs (
                id uuid NOT NULL CONSTRAINT "PK_programs" PRIMARY KEY,
                name varchar(160) NOT NULL,
                description varchar(2000) NOT NULL,
                destination_url varchar(2048) NOT NULL,
                currency varchar(3) NOT NULL,
                price_minor bigint NOT NULL,
                commission_bps integer NOT NULL,
                is_active boolean NOT NULL,
                created_at timestamptz NOT NULL,
                photo_id uuid,
                CONSTRAINT "FK_programs_product_images_photo_id"
                    FOREIGN KEY (photo_id) REFERENCES affiliate.product_images(id) ON DELETE RESTRICT,
                CONSTRAINT programs_price_positive CHECK (price_minor > 0),
                CONSTRAINT programs_commission_bps_valid CHECK (commission_bps BETWEEN 0 AND 10000),
                CONSTRAINT programs_currency_valid CHECK (currency ~ '^[A-Z]{3}$')
            );

            CREATE TABLE affiliate.links (
                id uuid NOT NULL CONSTRAINT "PK_links" PRIMARY KEY,
                program_id uuid NOT NULL,
                affiliate_id uuid NOT NULL,
                code varchar(64) NOT NULL,
                created_at timestamptz NOT NULL,
                CONSTRAINT "FK_links_programs_program_id"
                    FOREIGN KEY (program_id) REFERENCES affiliate.programs(id) ON DELETE RESTRICT
            );

            CREATE TABLE affiliate.clicks (
                id uuid NOT NULL CONSTRAINT "PK_clicks" PRIMARY KEY,
                link_id uuid NOT NULL,
                created_at timestamptz NOT NULL,
                CONSTRAINT "FK_clicks_links_link_id"
                    FOREIGN KEY (link_id) REFERENCES affiliate.links(id) ON DELETE RESTRICT
            );

            CREATE TABLE affiliate.payments (
                id uuid NOT NULL CONSTRAINT "PK_payments" PRIMARY KEY,
                link_id uuid NOT NULL,
                reference varchar(128) NOT NULL,
                status varchar(32) NOT NULL,
                currency varchar(3) NOT NULL,
                amount_minor bigint NOT NULL,
                commission_bps integer NOT NULL,
                created_at timestamptz NOT NULL,
                paid_at timestamptz,
                CONSTRAINT "FK_payments_links_link_id"
                    FOREIGN KEY (link_id) REFERENCES affiliate.links(id) ON DELETE RESTRICT,
                CONSTRAINT payments_amount_positive CHECK (amount_minor > 0),
                CONSTRAINT payments_commission_bps_valid CHECK (commission_bps BETWEEN 0 AND 10000),
                CONSTRAINT payments_currency_valid CHECK (currency ~ '^[A-Z]{3}$')
            );

            CREATE TABLE affiliate.commissions (
                id uuid NOT NULL CONSTRAINT "PK_commissions" PRIMARY KEY,
                payment_id uuid NOT NULL,
                affiliate_id uuid NOT NULL,
                currency varchar(3) NOT NULL,
                amount_minor bigint NOT NULL,
                created_at timestamptz NOT NULL,
                CONSTRAINT "FK_commissions_payments_payment_id"
                    FOREIGN KEY (payment_id) REFERENCES affiliate.payments(id) ON DELETE RESTRICT,
                CONSTRAINT commissions_amount_nonnegative CHECK (amount_minor >= 0),
                CONSTRAINT commissions_currency_valid CHECK (currency ~ '^[A-Z]{3}$')
            );

            CREATE TABLE affiliate.outbox_messages (
                id uuid NOT NULL CONSTRAINT "PK_outbox_messages" PRIMARY KEY,
                type varchar(100) NOT NULL,
                payload jsonb NOT NULL,
                created_at timestamptz NOT NULL,
                available_at timestamptz NOT NULL,
                published_at timestamptz,
                lease_until timestamptz,
                lease_id uuid,
                attempts integer NOT NULL,
                last_error varchar(400),
                CONSTRAINT outbox_attempts_nonnegative CHECK (attempts >= 0),
                CONSTRAINT outbox_lease_complete CHECK ((lease_id IS NULL) = (lease_until IS NULL))
            );

            CREATE INDEX "IX_programs_created_at_id" ON affiliate.programs (created_at, id) WHERE is_active;
            CREATE INDEX "IX_programs_photo_id" ON affiliate.programs (photo_id);
            CREATE INDEX "IX_product_images_created_at" ON affiliate.product_images (created_at);

            CREATE UNIQUE INDEX "IX_links_code" ON affiliate.links (code);
            CREATE UNIQUE INDEX "IX_links_affiliate_id_program_id" ON affiliate.links (affiliate_id, program_id);
            CREATE INDEX "IX_links_affiliate_id_created_at_id" ON affiliate.links (affiliate_id, created_at, id);
            CREATE INDEX "IX_links_program_id" ON affiliate.links (program_id);

            CREATE INDEX "IX_clicks_link_id_created_at" ON affiliate.clicks (link_id, created_at);

            CREATE UNIQUE INDEX "IX_payments_reference" ON affiliate.payments (reference);
            CREATE INDEX "IX_payments_link_id_status_created_at" ON affiliate.payments (link_id, status, created_at);

            CREATE UNIQUE INDEX "IX_commissions_payment_id" ON affiliate.commissions (payment_id);
            CREATE INDEX "IX_commissions_affiliate_id_created_at_id" ON affiliate.commissions (affiliate_id, created_at, id);

            CREATE INDEX "IX_outbox_messages_available_at_id" ON affiliate.outbox_messages (available_at, id)
                WHERE published_at IS NULL;
            CREATE INDEX "IX_outbox_messages_published_at" ON affiliate.outbox_messages (published_at)
                WHERE published_at IS NOT NULL;
            """);

        AffiliateSchemaSecurity.ProtectInitialTables(migrationBuilder);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable("outbox_messages", "affiliate");
        migrationBuilder.DropTable("commissions", "affiliate");
        migrationBuilder.DropTable("payments", "affiliate");
        migrationBuilder.DropTable("clicks", "affiliate");
        migrationBuilder.DropTable("links", "affiliate");
        migrationBuilder.DropTable("programs", "affiliate");
        migrationBuilder.DropTable("product_images", "affiliate");
    }
}
