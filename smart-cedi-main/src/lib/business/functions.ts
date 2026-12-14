import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { CONTACT_CATEGORIES, INTERESTS } from "@/data/business";
import { PRODUCTS } from "@/data/products";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VISITOR = /^[a-zA-Z0-9-]{8,80}$/;

function adminEmails(): string[] {
  const extra = typeof process !== "undefined" ? (process.env.ADMIN_EMAILS ?? "") : "";
  return ["smartcedishop@gmail.com", ...extra.split(",")]
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function clean(value: unknown, max: number): string {
  return String(value ?? "").trim().slice(0, max);
}

async function sql() {
  const { getSql } = await import("@/lib/db");
  return getSql();
}

async function countryCode(): Promise<string | null> {
  try {
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const raw = getRequestHeader("x-vercel-ip-country") || getRequestHeader("cf-ipcountry") || "";
    if (!/^[A-Za-z]{2}$/.test(raw)) return null;
    return raw.toUpperCase();
  } catch {
    return null;
  }
}

async function deliver(subject: string, text: string) {
  const { deliverAdminNotice } = await import("@/lib/business/mail.server");
  return deliverAdminNotice(subject, text);
}

async function notify(kind: string, summary: string, delivery: string) {
  const db = await sql();
  await db`
    insert into notification_log (id, kind, summary, delivery_status)
    values (${crypto.randomUUID()}, ${kind}, ${summary}, ${delivery})
  `;
}

export const recordEvent = createServerFn({ method: "POST" })
  .validator(
    (data: {
      visitorKey: string;
      eventType: string;
      path: string;
      productSlug: string;
      referrerHost?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      device?: string;
    }) => data,
  )
  .handler(async ({ data }) => {
  const body = data;
  const visitorKey = clean(body.visitorKey, 80);
  const eventType = clean(body.eventType, 40);
  if (!VISITOR.test(visitorKey)) return { ok: false as const };
  if (eventType !== "page_view" && eventType !== "product_view" && eventType !== "checkout_start") {
    return { ok: false as const };
  }
  const path = clean(body.path, 180).split("?")[0];
  if (path.startsWith("/admin") || path.startsWith("/login")) return { ok: true as const };
  const productSlug = clean(body.productSlug, 80);
  const known = PRODUCTS.some((product) => product.slug === productSlug);
  const db = await sql();
  await db`
    insert into analytics_events (
      visitor_key, event_type, path, product_slug, referrer_host, utm_source, utm_medium, utm_campaign, device, country
    ) values (
      ${visitorKey},
      ${eventType},
      ${path || null},
      ${known ? productSlug : null},
      ${clean(body.referrerHost, 120) || null},
      ${clean(body.utmSource, 80) || null},
      ${clean(body.utmMedium, 80) || null},
      ${clean(body.utmCampaign, 80) || null},
      ${clean(body.device, 20) || null},
      ${await countryCode()}
    )
  `;
  return { ok: true as const };
});

export const subscribeEmail = createServerFn({ method: "POST" })
  .validator((data: { email: string; consent: boolean; interests?: string[]; source?: string }) => data)
  .handler(async ({ data }) => {
  const body = data;
  const email = clean(body.email, 180).toLowerCase();
  if (!EMAIL.test(email) || body.consent !== true) return { ok: false as const, error: "Email and consent are required." };
  const picked = Array.isArray(body.interests)
    ? body.interests.map((item) => clean(item, 40)).filter((item) => (INTERESTS as readonly string[]).includes(item))
    : [];
  const db = await sql();
  const token = crypto.randomUUID();
  const id = crypto.randomUUID();
  await db`
    insert into email_subscribers (id, email, consent, source, interests, unsubscribe_token)
    values (${id}, ${email}, ${true}, ${clean(body.source, 80) || null}, ${picked.join(", ")}, ${token})
    on conflict (email) do update set
      consent = true,
      source = excluded.source,
      interests = excluded.interests,
      unsubscribed_at = null,
      unsubscribe_token = excluded.unsubscribe_token
  `;
  const source = clean(body.source, 80) || "the website";
  const at = new Date().toISOString();
  await notify(
    "subscriber",
    "New email subscriber",
    await deliver(
      "New Smart Cedi email subscriber",
      [
        `Email: ${email}`,
        `Interests: ${picked.join(", ") || "none"}`,
        "Consent: granted",
        `Source: ${source}`,
        `Time: ${at}`,
      ].join("\n"),
    ),
  );
  return { ok: true as const };
});

export const unsubscribeEmail = createServerFn({ method: "POST" })
  .validator((data: { token: string }) => data)
  .handler(async ({ data }) => {
  const token = clean(data.token, 80);
  if (!token) return { ok: false as const };
  const db = await sql();
  const rows = await db<{ id: string }>`
    update email_subscribers
    set unsubscribed_at = now(), consent = false
    where unsubscribe_token = ${token} and unsubscribed_at is null
    returning id
  `;
  return { ok: rows.length > 0 };
});

export const submitInquiry = createServerFn({ method: "POST" })
  .validator((data: { name?: string; email: string; category: string; message: string }) => data)
  .handler(async ({ data }) => {
  const body = data;
  const email = clean(body.email, 180).toLowerCase();
  const category = clean(body.category, 80);
  const message = clean(body.message, 2000);
  const name = clean(body.name, 120);
  if (!EMAIL.test(email) || message.length < 8) return { ok: false as const, error: "Add a valid email and a message." };
  if (!(CONTACT_CATEGORIES as readonly string[]).includes(category)) {
    return { ok: false as const, error: "Choose a subject." };
  }
  const at = new Date().toISOString();
  const delivery = await deliver(
    `Smart Cedi inquiry: ${category}`,
    [
      `Name: ${name || "not provided"}`,
      `Email: ${email}`,
      `Category: ${category}`,
      `Message: ${message}`,
      `Time: ${at}`,
    ].join("\n"),
  );
  const db = await sql();
  await db`
    insert into contact_inquiries (id, name, email, category, message, notify_status)
    values (${crypto.randomUUID()}, ${name || null}, ${email}, ${category}, ${message}, ${delivery})
  `;
  await notify("inquiry", `New contact inquiry: ${category}`, delivery);
  return { ok: true as const, delivery };
});

type CountRow = { n: number };
type SourceRow = { label: string; n: number };
type ProductRow = { product_slug: string; n: number };
type ActivityRow = { event_type: string; path: string | null; product_slug: string | null; created_at: string };
type SubscriberRow = { email: string; source: string | null; interests: string; created_at: string; consent: boolean };
type InquiryRow = { name: string | null; email: string; category: string; message: string; created_at: string; notify_status: string };
type NoticeRow = { kind: string; summary: string; delivery_status: string; created_at: string };
type OrderRow = {
  payhip_id: string;
  email: string | null;
  currency: string | null;
  amount_cents: number | null;
  purchased_at: string | null;
  created_at: string;
  product_name: string | null;
  quantity: number | null;
};
type SaleRow = { label: string; quantity: number; n: number };

async function loadForUser(userId: string) {
    const db = await sql();
    const users = await db<{ email: string; emailVerified: boolean }>`
      select email, "emailVerified" from "user" where id = ${userId}
    `;
    const email = users[0]?.email?.toLowerCase() ?? "";
    if (!users[0]?.emailVerified || !adminEmails().includes(email)) {
      return { access: "denied" as const, email: email || null };
    }

    const visitorsToday = await db<CountRow>`
      select count(distinct visitor_key)::int as n from analytics_events
      where created_at >= date_trunc('day', now())
    `;
    const visitorsWeek = await db<CountRow>`
      select count(distinct visitor_key)::int as n from analytics_events
      where created_at >= now() - interval '7 days'
    `;
    const visitorsMonth = await db<CountRow>`
      select count(distinct visitor_key)::int as n from analytics_events
      where created_at >= now() - interval '30 days'
    `;
    const visitorsTotal = await db<CountRow>`select count(distinct visitor_key)::int as n from analytics_events`;
    const pageViews = await db<CountRow>`select count(*)::int as n from analytics_events where event_type = 'page_view'`;
    const productViews = await db<CountRow>`select count(*)::int as n from analytics_events where event_type = 'product_view'`;
    const checkouts = await db<CountRow>`select count(*)::int as n from analytics_events where event_type = 'checkout_start'`;
    const subscribers = await db<CountRow>`select count(*)::int as n from email_subscribers where unsubscribed_at is null`;
    const subscribersWeek = await db<CountRow>`
      select count(*)::int as n from email_subscribers
      where unsubscribed_at is null and created_at >= now() - interval '7 days'
    `;
    const returning = await db<CountRow>`
      select count(*)::int as n from (
        select visitor_key from analytics_events
        group by visitor_key
        having count(distinct created_at::date) > 1
      ) returning_visitors
    `;
    const sources = await db<SourceRow>`
      select coalesce(nullif(utm_source, ''), nullif(referrer_host, ''), 'direct') as label, count(*)::int as n
      from analytics_events
      where event_type = 'page_view'
      group by 1
      order by n desc
      limit 8
    `;
    const devices = await db<SourceRow>`
      select coalesce(nullif(device, ''), 'unknown') as label, count(distinct visitor_key)::int as n
      from analytics_events
      group by 1
      order by n desc
    `;
    const countries = await db<SourceRow>`
      select coalesce(country, 'not reported') as label, count(distinct visitor_key)::int as n
      from analytics_events
      group by 1
      order by n desc
      limit 8
    `;
    const products = await db<ProductRow>`
      select product_slug, count(*)::int as n
      from analytics_events
      where event_type = 'product_view' and product_slug is not null
      group by product_slug
      order by n desc
    `;
    const checkoutByProduct = await db<ProductRow>`
      select product_slug, count(*)::int as n
      from analytics_events
      where event_type = 'checkout_start' and product_slug is not null
      group by product_slug
    `;
    const activity = await db<ActivityRow>`
      select event_type, path, product_slug, created_at::text as created_at
      from analytics_events
      order by created_at desc
      limit 12
    `;
    const subscriberRows = await db<SubscriberRow>`
      select email, source, interests, created_at::text as created_at, consent
      from email_subscribers
      order by created_at desc
      limit 20
    `;
    const inquiries = await db<InquiryRow>`
      select name, email, category, message, created_at::text as created_at, notify_status
      from contact_inquiries
      order by created_at desc
      limit 20
    `;
    const pages = await db<SourceRow>`
      select coalesce(path, '/') as label, count(*)::int as n
      from analytics_events
      where event_type = 'page_view'
      group by 1
      order by n desc
      limit 8
    `;
    const channels = await db<SourceRow>`
      select
        case
          when coalesce(utm_source, '') <> '' then 'campaign'
          when coalesce(referrer_host, '') = '' then 'direct'
          when referrer_host ~* '(google|bing|duckduckgo|yahoo|baidu)' then 'search'
          when referrer_host ~* '(facebook|instagram|tiktok|t\\.co|twitter|x\\.com|linkedin|youtube)' then 'social'
          else 'referral'
        end as label,
        count(distinct visitor_key)::int as n
      from analytics_events
      where event_type = 'page_view'
      group by 1
      order by n desc
    `;
    const notices = await db<NoticeRow>`
      select kind, summary, delivery_status, created_at::text as created_at
      from notification_log
      order by created_at desc
      limit 12
    `;
    const payhipConnected = Boolean(process.env.PAYHIP_API_KEY);
    const emailReady = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
    const orderRows = payhipConnected
      ? await db<OrderRow>`
          select o.payhip_id, o.email, o.currency, o.amount_cents,
                 o.purchased_at::text as purchased_at,
                 o.created_at::text as created_at,
                 coalesce(string_agg(coalesce(i.product_name, 'Unnamed product') || ' × ' || i.quantity::text, ', '), o.product_name) as product_name,
                 coalesce(sum(i.quantity), 0)::int as quantity
          from orders o
          left join order_items i on i.payhip_id = o.payhip_id
          group by o.payhip_id, o.email, o.currency, o.amount_cents, o.purchased_at, o.created_at, o.product_name
          order by o.created_at desc
          limit 20
        `
      : [];
    const orderCount = payhipConnected
      ? await db<CountRow>`select count(*)::int as n from orders`
      : [];
    const orderSum = payhipConnected
      ? await db<{ currency: string | null; cents: number }>`
          select currency, coalesce(sum(amount_cents), 0)::int as cents
          from orders
          group by currency
        `
      : [];
    const sales = payhipConnected
      ? await db<SaleRow>`
          select coalesce(nullif(product_name, ''), 'Unnamed product') as label,
                 coalesce(sum(quantity), 0)::int as quantity,
                 count(*)::int as n
          from order_items
          group by 1
          order by n desc
        `
      : [];

    const checkoutMap = new Map(checkoutByProduct.map((row) => [row.product_slug, row.n]));
    const views = pageViews[0]?.n ?? 0;
    const checkoutCount = checkouts[0]?.n ?? 0;

    return {
      access: "admin" as const,
      email,
      purchases: payhipConnected ? (orderCount[0]?.n ?? 0) : ("not_connected" as const),
      revenue: payhipConnected
        ? orderSum.length === 0
          ? 0
          : orderSum.map((row) => ({ currency: row.currency, cents: row.cents }))
        : ("not_connected" as const),
      emailDelivery: emailReady ? ("configured" as const) : ("not_connected" as const),
      overview: {
        visitorsToday: visitorsToday[0]?.n ?? 0,
        visitorsWeek: visitorsWeek[0]?.n ?? 0,
        visitorsMonth: visitorsMonth[0]?.n ?? 0,
        visitorsTotal: visitorsTotal[0]?.n ?? 0,
        pageViews: views,
        productViews: productViews[0]?.n ?? 0,
        subscribers: subscribers[0]?.n ?? 0,
        newSubscribersWeek: subscribersWeek[0]?.n ?? 0,
        checkoutStarts: checkoutCount,
        returningVisitors: returning[0]?.n ?? 0,
        recordedCheckoutRate: views > 0 ? Math.round((checkoutCount / views) * 1000) / 10 : null,
      },
      sources,
      channels,
      pages,
      devices,
      countries,
      products: products.map((row) => ({
        slug: row.product_slug,
        name: PRODUCTS.find((product) => product.slug === row.product_slug)?.name ?? row.product_slug,
        views: row.n,
        checkouts: checkoutMap.get(row.product_slug) ?? 0,
      })),
      activity: activity.map((row) => ({
        label: activityLabel(row),
        at: row.created_at,
      })),
      notices,
      orders: orderRows,
      sales,
      subscribers: subscriberRows,
      inquiries,
    };
}

export const getAdminDashboard = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => loadForUser(context.userId));

function activityLabel(row: ActivityRow): string {
  const name = PRODUCTS.find((product) => product.slug === row.product_slug)?.name;
  if (row.event_type === "checkout_start") return `Checkout started${name ? ` for ${name}` : ""}`;
  if (row.event_type === "product_view") return `Visitor viewed ${name ?? "a product"}`;
  if (row.path === "/") return "Visitor viewed homepage";
  if (row.path) return `Visitor viewed ${row.path}`;
  return "Visitor viewed a page";
}

export const answerBusinessQuestion = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((data: { question: string }) => data)
  .handler(async ({ data, context }) => {
    const dashboard = await loadForUser(context.userId);
    if (dashboard.access !== "admin") return { access: "denied" as const, answer: "" };
    const question = clean(data.question, 240).toLowerCase();
    if (!question) {
      return {
        access: "admin" as const,
        answer:
          "These answers are calculated from recorded events, not from an AI service. Ask about visitors, product views, subscribers, checkout starts, or traffic sources.",
      };
    }
    const overview = dashboard.overview;
    let answer =
      "These answers are calculated from recorded events, not from an AI service. Ask about visitors, product views, subscribers, checkout starts, or traffic sources.";
    if (question.includes("week") && question.includes("visit")) {
      answer = `${overview.visitorsWeek} distinct visitors were recorded in the last 7 days.`;
    } else if (question.includes("subscriber") || question.includes("email")) {
      answer = `${overview.subscribers} people are subscribed. ${overview.newSubscribersWeek} joined in the last 7 days.`;
    } else if (question.includes("checkout")) {
      answer =
        dashboard.purchases === "not_connected"
          ? `${overview.checkoutStarts} Payhip checkout clicks have been recorded. Payhip sales are not connected.`
          : `${overview.checkoutStarts} Payhip checkout clicks have been recorded. ${dashboard.purchases} verified purchases are stored.`;
    } else if (question.includes("source") || question.includes("traffic")) {
      const top = dashboard.sources[0];
      answer = top
        ? `${top.label} is the largest recorded page-view source (${top.n}).`
        : "No traffic sources have been recorded yet.";
    } else if (question.includes("product") || question.includes("view")) {
      const top = dashboard.products[0];
      answer = top ? `${top.name} has the most recorded views (${top.views}).` : "No product views have been recorded yet.";
    } else if (question.includes("summar") || question.includes("week")) {
      const purchases =
        dashboard.purchases === "not_connected"
          ? "Payhip purchases and revenue are not connected."
          : `${dashboard.purchases} verified purchases are stored.`;
      answer = `Last 7 days: ${overview.visitorsWeek} visitors. Overall: ${overview.pageViews} page views, ${overview.checkoutStarts} checkout clicks, ${overview.newSubscribersWeek} new subscribers. ${purchases}`;
    } else if (question.includes("today") || question.includes("visitor")) {
      answer = `${overview.visitorsToday} distinct visitors were recorded today. ${overview.visitorsTotal} in total.`;
    }
    try {
      const db = await sql();
      await db`
        insert into ai_question_log (id, admin_user_id, question, answer)
        values (${crypto.randomUUID()}, ${context.userId}, ${question}, ${answer})
      `;
    } catch {
      // The answer still returns if the audit table is not ready.
    }
    return { access: "admin" as const, answer };
  });
