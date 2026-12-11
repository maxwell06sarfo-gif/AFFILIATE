# PostgreSQL on Supabase

The API owns the `affiliate` schema. Keep it out of the Supabase Data API’s exposed schemas. Browser sessions use Supabase Auth. The .NET API checks JWT identity and scopes affiliate queries by the authenticated user ID, then connects to PostgreSQL with its server-side runtime credential. [Supabase API security](https://supabase.com/docs/guides/api/securing-your-api)

## Roles and deployment

Create a dedicated PostgreSQL login named `affiliate_runtime` before the first production migration. Set its password through your database administration client and store it in Render’s secret configuration. For example, with `psql` as the migration owner:

```sql
create role affiliate_runtime login nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
```

Use the psql `\password affiliate_runtime` command to assign the password without storing a plaintext password in SQL history. The first migration grants that role schema usage, table-specific privileges and matching row-level policies. The migration login retains ownership and runs future DDL. Set `ConnectionStrings__Affiliate` to the runtime login and `ConnectionStrings__Migration` to the migration login. Local disposable PostgreSQL instances can use the owner login for both.

Run migrations during Render pre-deploy and deploy backward-compatible DDL while the previous API still serves requests. Add columns or indexes first, deploy dual-compatible code and backfill in bounded batches, then retire old columns in a later release. Investigate prolonged lock waits before retrying migration. [Applying EF Core migrations](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying)

Use the primary’s direct connection when IPv6 or the IPv4 add-on is available. Render environments with IPv4-only connectivity can use the Supabase session pooler for migrations. Start runtime with a small per-instance Npgsql pool and `SSL Mode=VerifyFull` with the appropriate CA trust configured. If runtime uses the transaction pooler, leave prepared statements disabled and keep session state out of queries. Set connection limits using the total of API replicas, worker processes, operational connections and migration headroom. [Connecting to Supabase Postgres](https://supabase.com/docs/guides/database/connecting-to-postgres)

## Programs

An administrator maintains Smart Cedi products and their Payhip checkout mappings in the admin portal. A product needs a unique slug and Payhip product URL to appear in the public hub. Legacy products can remain in the database with a null slug. For a disposable development database, seed a draft only. The price is stored in Ghana pesewas.

```sql
insert into affiliate.programs
    (id, name, description, destination_url, currency, price_minor, commission_bps, is_active, created_at, slug)
values
    ('28d808a9-1cac-4d6a-9ac5-7a92632e234e', 'Demo program',
     'Sample catalog entry for local testing', 'https://example.com/', 'GHS', 10000, 0, false, now(), 'demo-program')
on conflict (id) do nothing;
```

Each product can reference one photo in a private table. Uploads are limited to 2 MiB and the API checks JPEG, PNG or WebP headers and dimensions. Catalog queries read the image ID without loading the bytes. The API serves photos assigned to active products and allows a 60-second public cache, so a recently deactivated image can remain in a browser cache briefly.

An upload becomes public when an admin assigns it to an active product. Replacing a photo or leaving an editor before saving can leave an unreferenced upload. The operator can periodically delete older unreferenced rows in small batches, with a grace period longer than the longest expected admin editing session. The foreign key protects assigned images if cleanup runs during an edit.

## Smart Cedi agents and money records

The forward migration preserves existing programs, Paystack records and photo storage. It adds a compound key to existing affiliate links so that a commission can reference a link and its owner together. Rehearse the migration against a database copy with representative link volume if the legacy catalog already serves traffic. Smart Cedi enrollment creates a pending profile keyed by the user's Supabase ID. PostgreSQL issues a unique, branded agent code from a sequence. Gaps are normal when transactions are rolled back. Share links become eligible while the profile is approved.

Referral clicks record the agent and, for a product link, its program. The platform records the referring hostname rather than the complete referring URL. A general referral can be recorded without a product. The first-party attribution cookie represents the most recent eligible click for up to 30 days. A separate agent-product mapping tells the API which Payhip affiliate URL to use. Reconcile Payhip orders by the provider reference because only Payhip reports the payable commission.

Manual commissions and confirmed Mobile Money payouts record exact Ghana pesewas. The GH₵5 target is for program economics. A verified Payhip report can record a higher amount. The database rejects a repeated reference regardless of case, and foreign keys prevent associating a commission with another agent's link or payout. The payout table is append-only for the runtime role. The confirmation transaction records the transfer, then marks the approved commission rows paid together. Store a transfer reference, network and the recipient's last four digits where applicable.

## Workload and replication

Redirect lookups and dashboards drive reads. Clicks, payments and the outbox drive writes. The unique link code index serves redirect lookups and each link/date index supports dashboard queries. Unique references and a unique commission payment ID guard payment replay. Checkout, reconciliation, deduplication, outbox leasing and inserts use the primary. Redis or in-process cache entries can cover read-heavy, short-lived data within the API’s consistency requirements.

Start with a single managed primary and verified backups. Route reporting reads to a Supabase read replica when measured load justifies it and reports can tolerate replication lag. Keep checkout, affiliate link creation and immediately refreshed dashboards on the primary when users need read-your-writes. Measure replica lag, database and application pool waits, locks, slow queries, write rate, oldest unpublished outbox age and disk growth. Rehearse backup restoration on an isolated database and measure actual data loss and recovery time. [Supabase read replicas](https://supabase.com/docs/guides/platform/read-replicas)

