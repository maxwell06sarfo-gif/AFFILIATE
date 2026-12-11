# Smart Cedi Affiliate Hub

A separate affiliate management app for Smart Cedi, a digital products business serving university students in Ghana. The Hub runs on React, TypeScript, ASP.NET Core .NET 10, and a private PostgreSQL schema on Supabase. The public store owns the buyer-facing homepage and product pages. Payhip handles checkout and reports affiliate commissions.

## Run the preview

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open [the local preview](http://localhost:5173). Run Vite without frontend environment variables to see demo data. The preview uses sample referral URLs and commissions. Use development credentials for account approval, payouts, and other authenticated flows.

## Run with connected services

1. Configure a Supabase Auth project with email/password auth and an asymmetric signing key. Allow `http://localhost:5173/apply` as a development redirect and add the deployed Hub’s `/apply` URL for staging. Use verified accounts.
2. Copy [.env.example](.env.example) to `.env` and set `SUPABASE_URL`, `ADMIN_USER_ID` (the admin’s Supabase Auth subject UUID) and the public store origin in `STORE_URL`. Run `docker compose up --build` to start local PostgreSQL, RabbitMQ, the migration job, the private API and Nginx.
3. Copy [frontend/.env.example](frontend/.env.example) to `frontend/.env.local`. Set the project URL, public Supabase publishable key and gateway address. Use a fresh account to apply at `/apply` and the configured admin account at `/admin` to review it.
4. Add and publish a product with a stable slug, an HTTPS Smart Cedi product page, and a direct Payhip product URL. Add the Payhip-issued affiliate URL for each agent and product in **Payhip Mapping**. An agent can copy a Smart Cedi branded link from **Today** or **Products**.
5. Connect the store routes and checkout buttons using the [store integration](docs/store-integration.md). Check the full journey on HTTPS staging with a designated Payhip test offer before using live traffic.

## Payhip reconciliation and payouts

Use GHS as the Payhip store’s currency for this setup. Enrol participating agents in your Payhip affiliate programme, assign products there, and copy the issued product-specific affiliate links into the Hub. [Payhip store currency](https://help.payhip.com/article/234-store-language-and-currency) · [Payhip affiliate setup](https://help.payhip.com/article/95-affiliates)

Match the agent against the Payhip affiliate identity and locate the product, transaction reference, and exact commission in Payhip records. Enter that record in **Reconciliation** and review it through pending, verified and approved. Hold a commission while refund evidence is under review. The intended GH₵5 ceiling is a review flag. Smart Cedi keeps the Payhip-confirmed amount. A monthly affiliate total can corroborate reconciliation, but use sale-level evidence for each sale and keep undocumented records unverified. [Payhip affiliate reports](https://help.payhip.com/article/95-affiliates)

Send Mobile Money separately through the business’s approved process. In **Payouts**, record the confirmed payment reference and up to 100 approved commissions for one approved agent per transfer. The Hub links the payout record and updates the selected commissions atomically. Keep recipient and banking details out of free-text notes. For post-payment refunds, preserve payout history and reconcile the adjustment through the business’s finance process.

## Deploy

- **Supabase:** Set up the restricted `affiliate_runtime` database role and the separate migration credential. Keep `affiliate` outside the Data API’s exposed schemas. [Database runbook](docs/database.md)
- **Render:** Import [render.yaml](render.yaml) for one Free public API web service. The startup script runs the EF migrations before the API listens. Configure both PostgreSQL credentials, the Vercel frontend origin, and the Supabase project URL. The API derives its public origin from Render's hostname. The Free configuration leaves RabbitMQ disconnected, so outbox events remain in PostgreSQL. Set `Store__Url` to the canonical HTTPS store origin, and put the API's HTTPS URL in Vercel's `VITE_API_URL`. Free services can take about a minute to resume after idle time. [Render Free limitations](https://render.com/docs/free)
- **Vercel:** Use the `frontend` directory as a Vite project. Set `VITE_API_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY`. Vite variables are public. [Vercel Vite setup](https://vercel.com/docs/frameworks/frontend/vite)
- **Public store:** Publish the two same-origin routes and update every participating product’s checkout button. Verify browser attribution and reconcile a designated test sale end to end. [Store integration](docs/store-integration.md)

Build with `npm run build` in `frontend` and run `dotnet test backend/Affiliate.Api.Tests/Affiliate.Api.Tests.csproj` from the repository root. See the [system design and launch checks](docs/architecture.md).



