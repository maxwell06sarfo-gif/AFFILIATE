# Smart Cedi Affiliate Hub system design

## High-level design

```mermaid
flowchart LR
    A[Agent or administrator] --> UI[Vercel Hub]
    UI --> AUTH[Supabase Auth]
    UI --> G[Nginx Render gateway]
    C[Buyer] --> S[Smart Cedi HTTPS public store]
    S -->|referral and checkout requests only| G
    G --> APP[Private ASP.NET Core monolith]
    APP --> PG[(Supabase PostgreSQL primary)]
    APP --> Q[RabbitMQ through transactional outbox]
    C -->|browser redirect| PH[Payhip]
    PH -->|Payhip reports and transaction evidence| F[Smart Cedi reconciliation operator]
    F --> UI
    F -->|manual confirmed payment| M[Mobile Money]
```

The API groups identity/approval, catalogue/links, attribution, ledger/payout, and collaboration inside one deployment. PostgreSQL is the source of truth for Hub state. Payhip is the source of truth for sales attribution and commission amounts. Mobile Money transfers happen outside the Hub.

## Low-level design

| Area | State and enforcement |
| --- | --- |
| Accounts | Supabase verifies identity. The Hub resolves the authenticated subject to an application state. Only approved agents read the dashboard and private agent tools. Administrator privileges come from a server-configured allowlist. |
| Product catalogue | Active HTTPS Smart Cedi destinations and Payhip fallback URLs are configured by administrators. Unique stable product slugs make branded URLs predictable. Photo uploads remain bounded and use validated media types. |
| Referrals | Public handlers resolve the unique approved agent code and optional product slug. A committed click sets a first-party opaque cookie with a 30-day expiry. On checkout, the Hub checks expiry, agent eligibility and the relevant agent-product URL. |
| Reconciliation | The administrator records an exact Payhip amount in pesewas with an external reference. The review path is pending, verified, and approved. A refund hold blocks payout and release returns the commission to pending. Amounts above GHS 5 are flagged for review while the reported amount is preserved. |
| Payout | A confirmed Mobile Money reference covers explicitly selected approved, unheld commissions for one agent and currency. A PostgreSQL transaction records the payout, binds each commission and appends the outbox event. |
| Collaboration | Approved agents own private planning and follow-up records. Messages and content submissions are visible to the relevant agent and authorised administrators. Ask Tony is a searchable guide. |

```mermaid
sequenceDiagram
    participant Buyer
    participant Store as Smart Cedi store
    participant Hub
    participant Payhip
    participant Admin
    Buyer->>Store: Open branded /ref URL
    Store->>Hub: Proxy same-origin referral
    Hub-->>Buyer: Redirect to page and set 30-day cookie
    Buyer->>Store: Buy selected product
    Store->>Hub: Proxy checkout with attribution cookie
    Hub-->>Buyer: Redirect to selected Payhip URL
    Buyer->>Payhip: Complete checkout
    Admin->>Payhip: Check reported sale and commission
    Admin->>Hub: Reconcile and approve exact amount
    Admin->>Hub: Record confirmed manual payout
```

## Reliability, performance and security

- Referral and checkout lookups are read-heavy. The append-only click stream is the likely largest write load. Keep referral lookup and checkout eligibility on the primary so product deactivation, agent suspension and recent referral state take effect without replica lag.
- Cache approved-agent catalogue reads with a bounded in-process TTL and serve photos with a short cache lifetime. Keep commission, payout and attribution eligibility outside shared caches. Add shared Redis caching or replica-backed reporting only after measuring query load, cache hit rate, and acceptable reporting delay.
- Use indexed lookups, async I/O, bounded concurrency at Nginx and Kestrel, and a small Npgsql pool per replica. Increase replicas against the total database connection budget and measure P95 latency, active connections, queue age, slow queries and replica lag before changing capacity.
- Uniqueness on external sale and payment references prevents replay. Financial state changes use transaction boundaries and status predicates to contain concurrent retries. Outbox leases use short transactions and skip locked rows. Consumers must deduplicate by event ID.
- During a broker outage, commission-review and payout writes still commit with their outbox event. Publication resumes after connectivity returns. A lease can expire after process failure, and a crash between broker confirmation and recording publication can produce a duplicate delivery. When PostgreSQL is unavailable, state-changing requests fail. Verify backup restoration and rehearse failover while legacy payment history remains preserved.
- Use verified TLS, private API ingress, strict origin CORS, data minimisation, administrative audit history, and server-side approved-agent checks. Scope store integration cookies to the public store host. Keep secrets and provider credentials outside browser builds, and avoid logging referral cookies, payment references and payout notes.
- Track invalid reconciliation attempts, repeated failed admin operations, oldest unpublished outbox age, and payout review exceptions. Review allowed Payhip redirect hosts and admin identities during each release.

## Capacity and recovery targets

| Concern | Staging target or decision |
| --- | --- |
| Referral and dashboard latency | Use an initial p95 target below 200 ms for referral responses and below 400 ms for dashboards under an agreed load profile. Track gateway, API and SQL timings independently. |
| Database headroom | Budget the maximum pool size across every API replica and reserve capacity for migrations and recovery. Inspect query plans and pool waits before raising concurrency. Add immutable reporting aggregates before introducing a read replica for history. |
| Traffic surges | Limit concurrent API work and keep commission review writes independent of broker availability. If dashboards saturate the primary, constrain their history window before increasing instances. |
| Payout concurrency | Lock the approved agent during the payout transaction, then use a guarded bulk update for the selected commissions. Roll back the entire payout if another transaction changes eligibility. Replay the same transfer reference idempotently and reject attempts to reuse it with different details. |
| Recovery | Set recovery point and recovery time objectives after choosing the Supabase backup and restore tier. Test restoring the catalogue, commission state, payout history and unpublished outbox before launch. |

## Release checks

Run the [store staging acceptance](store-integration.md) and test admin privilege escalation attempts, cross-agent access, repeat reconciliation, concurrent payout submission, refund holds, checkout fallbacks, anonymous/inactive referrals, broker recovery, and production restore. A clean migration must succeed when upgrading an existing Hub database and succeed on rerun. Measure performance against representative catalogue and click volume before committing production latency or throughput targets.

