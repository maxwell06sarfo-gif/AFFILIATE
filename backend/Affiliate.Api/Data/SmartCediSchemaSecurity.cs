using Microsoft.EntityFrameworkCore.Migrations;

namespace Affiliate.Api.Data;

internal static class SmartCediSchemaSecurity
{
    internal static void ProtectHubTables(MigrationBuilder migration)
    {
        migration.Sql("""
            CREATE UNIQUE INDEX manual_commissions_external_reference_unique
                ON affiliate.manual_commissions (lower(external_reference));
            CREATE UNIQUE INDEX payouts_reference_unique ON affiliate.payouts (lower(reference));

            ALTER TABLE affiliate.agent_profiles ENABLE ROW LEVEL SECURITY;
            ALTER TABLE affiliate.referral_clicks ENABLE ROW LEVEL SECURITY;
            ALTER TABLE affiliate.manual_commissions ENABLE ROW LEVEL SECURITY;
            ALTER TABLE affiliate.payouts ENABLE ROW LEVEL SECURITY;
            ALTER TABLE affiliate.hub_resources ENABLE ROW LEVEL SECURITY;

            DO $hub_privileges$
            DECLARE
                table_name text;
                browser_role text;
                hub_tables text[] := ARRAY['agent_profiles', 'referral_clicks',
                    'manual_commissions', 'payouts', 'hub_resources'];
            BEGIN
                FOREACH table_name IN ARRAY hub_tables
                LOOP
                    EXECUTE format('REVOKE ALL ON TABLE affiliate.%I FROM PUBLIC', table_name);
                    FOREACH browser_role IN ARRAY ARRAY['anon', 'authenticated', 'service_role']
                    LOOP
                        IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = browser_role) THEN
                            EXECUTE format('REVOKE ALL ON TABLE affiliate.%I FROM %I', table_name, browser_role);
                        END IF;
                    END LOOP;
                END LOOP;
                REVOKE ALL ON SEQUENCE affiliate.agent_code_sequence FROM PUBLIC;

                IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'affiliate_runtime') THEN
                    RETURN;
                END IF;

                GRANT USAGE ON SEQUENCE affiliate.agent_code_sequence TO affiliate_runtime;
                GRANT UPDATE (payhip_affiliate_url) ON affiliate.links TO affiliate_runtime;
                GRANT SELECT, INSERT ON affiliate.referral_clicks, affiliate.payouts TO affiliate_runtime;
                GRANT SELECT, INSERT, UPDATE ON affiliate.agent_profiles, affiliate.manual_commissions,
                    affiliate.hub_resources TO affiliate_runtime;

                FOREACH table_name IN ARRAY hub_tables
                LOOP
                    EXECUTE format(
                        'CREATE POLICY backend_access ON affiliate.%I TO affiliate_runtime USING (true) WITH CHECK (true)',
                        table_name
                    );
                END LOOP;
            END $hub_privileges$;
            """);
    }
}
