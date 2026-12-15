using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Affiliate.Api.Data.Migrations;

public partial class PayhipSalesAndAutomaticMapping : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>("payhip_affiliate_key", "agent_profiles",
            type: "character varying(64)", maxLength: 64, schema: "affiliate", nullable: true);
        migrationBuilder.AddColumn<bool>("payhip_auto_eligible", "programs",
            type: "boolean", schema: "affiliate", nullable: false, defaultValue: false);
        migrationBuilder.CreateIndex("IX_agent_profiles_payhip_affiliate_key", "agent_profiles", "payhip_affiliate_key",
            schema: "affiliate", unique: true, filter: "payhip_affiliate_key is not null");

        migrationBuilder.CreateTable(
            name: "payhip_sales",
            schema: "affiliate",
            columns: table => new
            {
                id = table.Column<Guid>(type: "uuid", nullable: false),
                transaction_id = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: false),
                program_id = table.Column<Guid>(type: "uuid", nullable: true),
                commission_id = table.Column<Guid>(type: "uuid", nullable: true),
                status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                flags = table.Column<string[]>(type: "text[]", nullable: false),
                amount_minor = table.Column<long>(type: "bigint", nullable: false),
                currency = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                promoted_by_affiliate = table.Column<bool>(type: "boolean", nullable: false),
                item_count = table.Column<int>(type: "integer", nullable: false),
                items = table.Column<string>(type: "jsonb", nullable: false),
                refunded_minor = table.Column<long>(type: "bigint", nullable: false),
                refunded_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                sold_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                received_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                reviewed_by = table.Column<Guid>(type: "uuid", nullable: true),
                reviewed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                review_note = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_payhip_sales", row => row.id);
                table.CheckConstraint("payhip_sales_status_valid", "status in ('no_action','open','matched','dismissed')");
                table.CheckConstraint("payhip_sales_amounts_valid", "amount_minor >= 0 and refunded_minor >= 0");
                table.CheckConstraint("payhip_sales_currency_valid", "currency ~ '^[A-Z]{3}$'");
                table.CheckConstraint("payhip_sales_matched_has_commission", "status <> 'matched' or commission_id is not null");
                table.ForeignKey("FK_payhip_sales_programs_program_id", row => row.program_id, "programs", "id",
                    principalSchema: "affiliate", onDelete: ReferentialAction.Restrict);
                table.ForeignKey("FK_payhip_sales_manual_commissions_commission_id", row => row.commission_id,
                    "manual_commissions", "id", principalSchema: "affiliate", onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex("IX_payhip_sales_program_id", "payhip_sales", "program_id", schema: "affiliate");
        migrationBuilder.CreateIndex("IX_payhip_sales_commission_id", "payhip_sales", "commission_id",
            schema: "affiliate", unique: true, filter: "commission_id is not null");
        migrationBuilder.CreateIndex("IX_payhip_sales_status_sold_at_id", "payhip_sales",
            new[] { "status", "sold_at", "id" }, schema: "affiliate");
        PayhipSchemaSecurity.ProtectSalesTable(migrationBuilder);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable("payhip_sales", "affiliate");
        migrationBuilder.DropIndex("IX_agent_profiles_payhip_affiliate_key", "agent_profiles", "affiliate");
        migrationBuilder.DropColumn("payhip_affiliate_key", "agent_profiles", "affiliate");
        migrationBuilder.DropColumn("payhip_auto_eligible", "programs", "affiliate");
    }
}
