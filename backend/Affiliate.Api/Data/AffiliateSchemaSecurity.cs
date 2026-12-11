using Microsoft.EntityFrameworkCore.Migrations;

namespace Affiliate.Api.Data;

internal static class AffiliateSchemaSecurity
{
    /// <summary>Enables the initial schema's API-only data access model.</summary>
    internal static void ProtectInitialTables(MigrationBuilder migration)
    {
        migration.Sql("""
            REVOKE ALL ON SCHEMA affiliate FROM PUBLIC;
            REVOKE ALL ON ALL TABLES IN SCHEMA affiliate FROM PUBLIC;

            ALTER TABLE affiliate.programs ENABLE ROW LEVEL SECURITY;
            ALTER TABLE affiliate.product_images ENABLE ROW LEVEL SECURITY;
            ALTER TABLE affiliate.links ENABLE ROW LEVEL SECURITY;
            ALTER TABLE affiliate.clicks ENABLE ROW LEVEL SECURITY;
            ALTER TABLE affiliate.payments ENABLE ROW LEVEL SECURITY;
            ALTER TABLE affiliate.commissions ENABLE ROW LEVEL SECURITY;
            ALTER TABLE affiliate.outbox_messages ENABLE ROW LEVEL SECURITY;

            DO $affiliate_privileges$
            DECLARE
                table_name text;
                browser_role text;
            BEGIN
                FOREACH browser_role IN ARRAY ARRAY['anon', 'authenticated', 'service_role']
                LOOP
                    IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = browser_role) THEN
                        EXECUTE format('REVOKE ALL ON SCHEMA affiliate FROM %I', browser_role);
                        EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA affiliate FROM %I', browser_role);
                    END IF;
                END LOOP;

                IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'affiliate_runtime') THEN
                    RETURN;
                END IF;

                GRANT USAGE ON SCHEMA affiliate TO affiliate_runtime;
                GRANT SELECT, INSERT ON affiliate.links, affiliate.clicks, affiliate.commissions,
                    affiliate.product_images TO affiliate_runtime;
                GRANT SELECT, INSERT, UPDATE ON affiliate.programs, affiliate.payments,
                    affiliate.outbox_messages TO affiliate_runtime;

                FOREACH table_name IN ARRAY ARRAY['programs', 'product_images', 'links', 'clicks', 'payments',
                    'commissions', 'outbox_messages']
                LOOP
                    EXECUTE format(
                        'CREATE POLICY backend_access ON affiliate.%I TO affiliate_runtime USING (true) WITH CHECK (true)',
                        table_name
                    );
                END LOOP;
            END $affiliate_privileges$;
            """);
    }
}
