using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Affiliate.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class SmartCediAffiliateHub : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateSequence(
                name: "agent_code_sequence",
                schema: "affiliate",
                maxValue: 999999999999999999L);

            migrationBuilder.AddColumn<string>(
                name: "payhip_product_url",
                schema: "affiliate",
                table: "programs",
                type: "character varying(2048)",
                maxLength: 2048,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "slug",
                schema: "affiliate",
                table: "programs",
                type: "character varying(120)",
                maxLength: 120,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "payhip_affiliate_url",
                schema: "affiliate",
                table: "links",
                type: "character varying(2048)",
                maxLength: 2048,
                nullable: true);

            migrationBuilder.AddUniqueConstraint(
                name: "AK_links_id_affiliate_id",
                schema: "affiliate",
                table: "links",
                columns: new[] { "id", "affiliate_id" });

            migrationBuilder.CreateTable(
                name: "agent_profiles",
                schema: "affiliate",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    agent_code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false, defaultValueSql: "'AF' || to_char(nextval('affiliate.agent_code_sequence'), 'FM999999999999999000')"),
                    display_name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    payout_preference = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: true),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    reviewed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    reviewed_by = table.Column<Guid>(type: "uuid", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_agent_profiles", x => x.id);
                    table.CheckConstraint("agent_profiles_code_valid", "agent_code ~ '^AF[0-9]{3,18}$'");
                    table.CheckConstraint("agent_profiles_review_complete", "(reviewed_at is null) = (reviewed_by is null)");
                    table.CheckConstraint("agent_profiles_status_valid", "status in ('pending','approved','rejected','suspended')");
                });

            migrationBuilder.CreateTable(
                name: "hub_resources",
                schema: "affiliate",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    agent_id = table.Column<Guid>(type: "uuid", nullable: false),
                    kind = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    body = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    is_admin = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_hub_resources", x => x.id);
                    table.CheckConstraint("hub_resources_kind_valid", "kind in ('plan','followup','content','message')");
                    table.ForeignKey(
                        name: "FK_hub_resources_agent_profiles_agent_id",
                        column: x => x.agent_id,
                        principalSchema: "affiliate",
                        principalTable: "agent_profiles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "payouts",
                schema: "affiliate",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    affiliate_id = table.Column<Guid>(type: "uuid", nullable: false),
                    reference = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: false),
                    amount_minor = table.Column<long>(type: "bigint", nullable: false),
                    currency = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    paid_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    recorded_by = table.Column<Guid>(type: "uuid", nullable: false),
                    mobile_money_network = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: true),
                    recipient_last_four = table.Column<string>(type: "character varying(4)", maxLength: 4, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_payouts", x => x.id);
                    table.UniqueConstraint("AK_payouts_id_affiliate_id", x => new { x.id, x.affiliate_id });
                    table.CheckConstraint("payouts_amount_positive", "amount_minor > 0");
                    table.CheckConstraint("payouts_currency_valid", "currency = 'GHS'");
                    table.CheckConstraint("payouts_recipient_valid", "recipient_last_four ~ '^[0-9]{4}$'");
                    table.ForeignKey(
                        name: "FK_payouts_agent_profiles_affiliate_id",
                        column: x => x.affiliate_id,
                        principalSchema: "affiliate",
                        principalTable: "agent_profiles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "referral_clicks",
                schema: "affiliate",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    affiliate_id = table.Column<Guid>(type: "uuid", nullable: false),
                    program_id = table.Column<Guid>(type: "uuid", nullable: true),
                    campaign = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    referrer_host = table.Column<string>(type: "character varying(253)", maxLength: 253, nullable: true),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_referral_clicks", x => x.id);
                    table.UniqueConstraint("AK_referral_clicks_id_affiliate_id", x => new { x.id, x.affiliate_id });
                    table.ForeignKey(
                        name: "FK_referral_clicks_agent_profiles_affiliate_id",
                        column: x => x.affiliate_id,
                        principalSchema: "affiliate",
                        principalTable: "agent_profiles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_referral_clicks_programs_program_id",
                        column: x => x.program_id,
                        principalSchema: "affiliate",
                        principalTable: "programs",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "manual_commissions",
                schema: "affiliate",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    link_id = table.Column<Guid>(type: "uuid", nullable: false),
                    affiliate_id = table.Column<Guid>(type: "uuid", nullable: false),
                    payout_id = table.Column<Guid>(type: "uuid", nullable: true),
                    referral_click_id = table.Column<Guid>(type: "uuid", nullable: true),
                    external_reference = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: false),
                    status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    hold_reason = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: true),
                    amount_minor = table.Column<long>(type: "bigint", nullable: false),
                    currency = table.Column<string>(type: "character varying(3)", maxLength: 3, nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    reported_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: false),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_manual_commissions", x => x.id);
                    table.CheckConstraint("manual_commissions_amount_positive", "amount_minor > 0");
                    table.CheckConstraint("manual_commissions_currency_valid", "currency = 'GHS'");
                    table.CheckConstraint("manual_commissions_payout_complete", "(status = 'paid') = (payout_id is not null)");
                    table.CheckConstraint("manual_commissions_status_valid", "status in ('pending','verified','approved','paid','held')");
                    table.ForeignKey(
                        name: "FK_manual_commissions_agent_profiles_affiliate_id",
                        column: x => x.affiliate_id,
                        principalSchema: "affiliate",
                        principalTable: "agent_profiles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_manual_commissions_links_link_id_affiliate_id",
                        columns: x => new { x.link_id, x.affiliate_id },
                        principalSchema: "affiliate",
                        principalTable: "links",
                        principalColumns: new[] { "id", "affiliate_id" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_manual_commissions_payouts_payout_id_affiliate_id",
                        columns: x => new { x.payout_id, x.affiliate_id },
                        principalSchema: "affiliate",
                        principalTable: "payouts",
                        principalColumns: new[] { "id", "affiliate_id" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_manual_commissions_referral_clicks_referral_click_id_affili~",
                        columns: x => new { x.referral_click_id, x.affiliate_id },
                        principalSchema: "affiliate",
                        principalTable: "referral_clicks",
                        principalColumns: new[] { "id", "affiliate_id" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_programs_slug",
                schema: "affiliate",
                table: "programs",
                column: "slug",
                unique: true,
                filter: "slug is not null");

            migrationBuilder.CreateIndex(
                name: "IX_links_program_id_payhip_affiliate_url",
                schema: "affiliate",
                table: "links",
                columns: new[] { "program_id", "payhip_affiliate_url" },
                unique: true,
                filter: "payhip_affiliate_url is not null");

            migrationBuilder.AddCheckConstraint(
                name: "programs_slug_valid",
                schema: "affiliate",
                table: "programs",
                sql: "slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'");

            migrationBuilder.CreateIndex(
                name: "IX_agent_profiles_agent_code",
                schema: "affiliate",
                table: "agent_profiles",
                column: "agent_code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_agent_profiles_status_created_at_id",
                schema: "affiliate",
                table: "agent_profiles",
                columns: new[] { "status", "created_at", "id" });

            migrationBuilder.CreateIndex(
                name: "IX_hub_resources_agent_id_kind_updated_at_id",
                schema: "affiliate",
                table: "hub_resources",
                columns: new[] { "agent_id", "kind", "updated_at", "id" });

            migrationBuilder.CreateIndex(
                name: "IX_manual_commissions_affiliate_id_status_created_at",
                schema: "affiliate",
                table: "manual_commissions",
                columns: new[] { "affiliate_id", "status", "created_at" });

            migrationBuilder.CreateIndex(
                name: "IX_manual_commissions_link_id_affiliate_id",
                schema: "affiliate",
                table: "manual_commissions",
                columns: new[] { "link_id", "affiliate_id" });

            migrationBuilder.CreateIndex(
                name: "IX_manual_commissions_payout_id_affiliate_id",
                schema: "affiliate",
                table: "manual_commissions",
                columns: new[] { "payout_id", "affiliate_id" });

            migrationBuilder.CreateIndex(
                name: "IX_manual_commissions_referral_click_id_affiliate_id",
                schema: "affiliate",
                table: "manual_commissions",
                columns: new[] { "referral_click_id", "affiliate_id" });

            migrationBuilder.CreateIndex(
                name: "IX_manual_commissions_status_created_at_id",
                schema: "affiliate",
                table: "manual_commissions",
                columns: new[] { "status", "created_at", "id" });

            migrationBuilder.CreateIndex(
                name: "IX_payouts_affiliate_id_paid_at_id",
                schema: "affiliate",
                table: "payouts",
                columns: new[] { "affiliate_id", "paid_at", "id" });

            migrationBuilder.CreateIndex(
                name: "IX_referral_clicks_affiliate_id_created_at",
                schema: "affiliate",
                table: "referral_clicks",
                columns: new[] { "affiliate_id", "created_at" });

            migrationBuilder.CreateIndex(
                name: "IX_referral_clicks_program_id",
                schema: "affiliate",
                table: "referral_clicks",
                column: "program_id");

            SmartCediSchemaSecurity.ProtectHubTables(migrationBuilder);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "hub_resources",
                schema: "affiliate");

            migrationBuilder.DropTable(
                name: "manual_commissions",
                schema: "affiliate");

            migrationBuilder.DropTable(
                name: "payouts",
                schema: "affiliate");

            migrationBuilder.DropTable(
                name: "referral_clicks",
                schema: "affiliate");

            migrationBuilder.DropTable(
                name: "agent_profiles",
                schema: "affiliate");

            migrationBuilder.DropIndex(
                name: "IX_programs_slug",
                schema: "affiliate",
                table: "programs");

            migrationBuilder.DropIndex(
                name: "IX_links_program_id_payhip_affiliate_url",
                schema: "affiliate",
                table: "links");

            migrationBuilder.DropCheckConstraint(
                name: "programs_slug_valid",
                schema: "affiliate",
                table: "programs");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_links_id_affiliate_id",
                schema: "affiliate",
                table: "links");

            migrationBuilder.DropColumn(
                name: "payhip_product_url",
                schema: "affiliate",
                table: "programs");

            migrationBuilder.DropColumn(
                name: "slug",
                schema: "affiliate",
                table: "programs");

            migrationBuilder.DropColumn(
                name: "payhip_affiliate_url",
                schema: "affiliate",
                table: "links");

            migrationBuilder.DropSequence(
                name: "agent_code_sequence",
                schema: "affiliate");
        }
    }
}
