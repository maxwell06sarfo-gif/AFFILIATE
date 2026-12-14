# Smart Cedi public store integration

Keep the public store and Affiliate Hub on separate applications. The store delegates two narrow GET routes to the public Hub gateway. All regular store pages, product content and delivery remain under the store’s existing hosting.

| Store route | Behaviour |
| --- | --- |
| `GET /ref/{agentCode}` | Record a valid general referral and redirect to the homepage. |
| `GET /ref/{agentCode}/{product-slug}` | Record a valid product referral and redirect to that product’s configured Smart Cedi page. |
| `GET /affiliate/checkout/{product-slug}` | Read the most recent valid store referral and redirect the buyer to the checkout product’s mapped Payhip affiliate URL. Use the product’s direct Payhip URL for a visit without eligible attribution or a configured agent mapping. |

For each participating product, point the primary purchase button at the same-origin route. Use a top-level navigation so Payhip receives the buyer’s normal browser navigation. Configure a valid direct Payhip fallback for every published product.

```html
<a href="/affiliate/checkout/semester-tracker-cgpa">Buy on Payhip</a>
```

Copy [the Nginx integration example](../infra/store-nginx.conf.example) into the public store’s proxy configuration if the store uses Nginx. For another hosting stack, implement the equivalent server-side reverse proxy. Preserve response status, `Location` and `Set-Cookie`. Forward only the Smart Cedi attribution cookie, keep the canonical public HTTPS store domain consistent, and bypass CDN caching on these routes. Proxy the browser’s original request to the Hub. A browser redirect to the Render gateway would set the cookie on the gateway’s domain.

The `__Host-smartcedi_ref` cookie contains a random click identifier and has a 30-day lifetime. Use HTTPS and preserve its host-only, Secure, HttpOnly and SameSite attributes. A later valid referral replaces the cookie. The Hub resolves the owning agent and current mapping for the product being purchased. This also supports a buyer who arrives at the homepage and later chooses a different product. Suspended agents and expired referrals are ineligible at checkout. These rules belong to the Hub; Payhip’s own affiliate cookie determines its reported commission. [Payhip affiliate attribution](https://help.payhip.com/article/95-affiliates)

## Bundled Smart Cedi storefront

Deploy the TanStack Start app in `smart-cedi-main` as its own storefront service. The storefront reads `GET /api/store/products` from the affiliate API on each catalogue load. Only published, checkout-enabled products appear. The public response contains product display fields. Payhip mappings remain server-side. Set `AFFILIATE_API_URL` on the storefront server if using an API other than the current Render service.

The storefront includes server handlers for `/ref/*` and `/affiliate/checkout/*`. Once its HTTPS address is assigned, set the API's `Store__Url` to that exact origin. In the affiliate admin, set each product's destination to `<store-origin>/products/<slug>`, add the direct Payhip listing, then publish. Add the Payhip affiliate mapping for each agent and product. Unpublished products disappear on the next catalogue load.

## Staging acceptance

1. In a fresh browser, open a general link and confirm it lands at the actual store homepage. Open a product link and verify the product page. Inspect the cookie’s host, expiry and security flags.
2. Open two valid referral links from different agents in sequence. Buy a product with mappings for both. Confirm the redirect matches the second agent’s Payhip URL for the checkout product. Repeat with no cookie, an expired attribution, a suspended agent, and a missing mapping.
3. Run an authorised Payhip test purchase. Match Payhip’s reported affiliate, product, reference and exact commission. Import it, check the dashboard, hold and release it, and approve it.
4. Confirm a designated manual test Mobile Money payment outside the Hub before recording it. Replaying the same reference must leave only one payout. Check that the confirmed amount and paid status appear in the correct agent workspace.
