import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/layout/page-shell";
import { GROK_PROVIDERS, authEnabled, signIn } from "@/lib/auth/client";
import { UserButton } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { answerBusinessQuestion, getAdminDashboard } from "@/lib/business/functions";
import { SITE } from "@/data/site";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Admin — Smart Cedi" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminPage,
});

type Dashboard = Awaited<ReturnType<typeof getAdminDashboard>>;

function AdminPage() {
  const { user, isPending } = useCurrentUserState();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void getAdminDashboard()
      .then((result) => {
        if (!cancelled) setDashboard(result);
      })
      .catch(() => {
        if (!cancelled) setError("The dashboard could not be loaded.");
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-5 py-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-widest text-gold-bright uppercase">Private</p>
            <h1 className="mt-2 font-display text-4xl">Smart Cedi admin</h1>
          </div>
          <UserButton />
        </div>

        {isPending ? <p className="mt-8 text-sm text-muted">Checking access…</p> : null}
        {!isPending && !user ? <SignInPanel /> : null}
        {error ? <p className="mt-8 text-sm text-gold-bright">{error}</p> : null}
        {dashboard?.access === "denied" ? (
          <p className="mt-8 max-w-xl text-sm text-muted">
            {dashboard.email ? `${dashboard.email} is signed in, but it is not a Smart Cedi administrator.` : "This account is not a Smart Cedi administrator."}{" "}
            Business numbers stay hidden.
          </p>
        ) : null}
        {dashboard?.access === "admin" ? <DashboardView dashboard={dashboard} /> : null}
      </div>
    </PageShell>
  );
}

function SignInPanel() {
  return (
    <div className="mt-8 max-w-md">
      <p className="text-sm text-muted">
        Sign in with the Google account for {SITE.email}. Visitors and students are not given this page.
      </p>
      {authEnabled ? (
        <div className="mt-6 flex flex-col gap-3">
          {GROK_PROVIDERS.map((provider) => (
            <button
              key={provider.providerId}
              type="button"
              onClick={() => signIn(provider.providerId, { callbackURL: "/admin" })}
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-gold px-4 text-sm font-semibold text-on-gold"
            >
              Continue with {provider.label}
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-6 text-sm text-muted">Sign-in is not switched on yet.</p>
      )}
    </div>
  );
}

function DashboardView({ dashboard }: { dashboard: Extract<Dashboard, { access: "admin" }> }) {
  const { overview } = dashboard;
  const rate =
    overview.recordedCheckoutRate === null ? "Not enough page views" : `${overview.recordedCheckoutRate}% of page views`;

  return (
    <div className="mt-8 space-y-10">
      <section>
        <h2 className="font-display text-2xl">Connections</h2>
        <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
          <li className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span>Visitor analytics</span>
            <span className="text-emerald-bright">Connected</span>
          </li>
          <li className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span>Email subscribers</span>
            <span className="text-emerald-bright">Connected</span>
          </li>
          <li className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span>Contact messages</span>
            <span className="text-emerald-bright">Connected</span>
          </li>
          <li className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span>Payhip purchases and revenue</span>
            <span className={dashboard.purchases === "not_connected" ? "text-gold-bright" : "text-ivory"}>
              {dashboard.purchases === "not_connected" ? "Not connected" : "Configured"}
            </span>
          </li>
          <li className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span>Email notifications</span>
            <span className={dashboard.emailDelivery === "not_connected" ? "text-gold-bright" : "text-ivory"}>
              {dashboard.emailDelivery === "not_connected" ? "Not connected" : "Configured"}
            </span>
          </li>
        </ul>
        <p className="mt-3 text-sm text-muted">
          Configured means the server secret is present. Nothing is marked working until a verified Payhip sale or an
          accepted Resend notice exists.
        </p>
      </section>

      <p className="max-w-3xl text-sm text-muted">
        Counts are first-party records from visitors who accepted analytics. They start at zero. Nothing here is a
        sample or an estimate from another tool.
      </p>

      <section>
        <h2 className="font-display text-2xl">Overview</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Visitors today" value={overview.visitorsToday} />
          <Stat label="Visitors this week" value={overview.visitorsWeek} />
          <Stat label="Visitors this month" value={overview.visitorsMonth} />
          <Stat label="Total visitors" value={overview.visitorsTotal} />
          <Stat label="Page views" value={overview.pageViews} />
          <Stat label="Product views" value={overview.productViews} />
          <Stat label="Email subscribers" value={overview.subscribers} />
          <Stat label="New subscribers, 7 days" value={overview.newSubscribersWeek} />
          <Stat label="Checkout clicks" value={overview.checkoutStarts} />
          <Stat label="Returning visitors" value={overview.returningVisitors} />
          <Stat
            label="Purchases"
            value={labelOrNumber(dashboard.purchases)}
            note={dashboard.purchases === "not_connected" ? "Not connected" : "Verified Payhip sales only"}
          />
          <Stat
            label="Revenue"
            value={revenueLabel(dashboard.revenue)}
            note={dashboard.revenue === "not_connected" ? "Not connected" : "Verified transaction totals"}
          />
        </div>
        <p className="mt-3 text-sm text-muted">Checkout click rate: {rate}. This is not a purchase conversion rate.</p>
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <ListBlock title="Traffic channels" rows={dashboard.channels} empty="No page views recorded yet." />
        <ListBlock title="Sources and campaigns" rows={dashboard.sources} empty="No source recorded yet." />
        <ListBlock title="Popular pages" rows={dashboard.pages} empty="No page views recorded yet." />
        <ListBlock title="Devices" rows={dashboard.devices} empty="No devices recorded yet." />
        <ListBlock title="Countries" rows={dashboard.countries} empty="No country was reported by the host." />
      </section>

      <section>
        <h2 className="font-display text-2xl">Products</h2>
        {dashboard.products.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No product views recorded yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
            {dashboard.products.map((product) => (
              <li key={product.slug} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-sm">{product.name}</span>
                <span className="text-sm text-muted">
                  {product.views} views · {product.checkouts} checkout clicks
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm text-muted">Views and checkout clicks are not purchases.</p>
      </section>

      <section>
        <h2 className="font-display text-2xl">Sales by product</h2>
        {dashboard.purchases === "not_connected" ? (
          <p className="mt-3 text-sm text-muted">Not connected</p>
        ) : dashboard.sales.length === 0 ? (
          <p className="mt-3 text-sm text-muted">0 verified sales.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
            {dashboard.sales.map((row) => (
              <li key={row.label} className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:justify-between">
                <span>{row.label}</span>
                <span className="text-muted">
                  {row.quantity} units · {row.n} lines
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-display text-2xl">Recent purchases</h2>
        {dashboard.purchases === "not_connected" ? (
          <p className="mt-3 text-sm text-muted">Not connected</p>
        ) : dashboard.orders.length === 0 ? (
          <p className="mt-3 text-sm text-muted">0 verified purchases.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {dashboard.orders.map((order, index) => (
              <li key={`${order.payhip_id}-${index}`} className="rounded-lg border border-line p-4 text-sm">
                <p className="font-semibold">{order.product_name ?? "Payhip purchase"}</p>
                <p className="text-muted">
                  {order.currency ? `${order.currency} ` : ""}
                  {order.amount_cents === null ? "Amount not provided" : (order.amount_cents / 100).toFixed(2)}
                  {` · ${order.quantity ?? 0} units`}
                </p>
                <p className="break-all text-muted">{order.email ?? "No customer email"}</p>
                <p className="text-muted">{order.purchased_at ?? order.created_at}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm text-muted">Revenue is the transaction total. It is not split across products.</p>
      </section>

      <section>
        <h2 className="font-display text-2xl">Email and messages</h2>
        <p className="mt-3 text-sm text-muted">
          {dashboard.emailDelivery === "not_connected"
            ? `Inbox target is ${SITE.email}. Email notifications are not connected, so subscribers and inquiries are stored here only.`
            : `Email notifications are configured for ${SITE.email}. Each row is marked sent only if Resend accepts it.`}
        </p>
        <h3 className="mt-6 font-display text-xl">Subscribers</h3>
        {dashboard.subscribers.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No subscribers yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
            {dashboard.subscribers.map((person) => (
              <li key={person.email} className="px-4 py-3 text-sm">
                <p className="break-all">{person.email}</p>
                <p className="text-muted">
                  {person.consent ? "Consent on" : "Consent off"}
                  {person.source ? ` · ${person.source}` : ""}
                  {person.interests ? ` · ${person.interests}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
        <h3 className="mt-6 font-display text-xl">Inquiries</h3>
        {dashboard.inquiries.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No messages yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {dashboard.inquiries.map((item) => (
              <li key={`${item.created_at}-${item.email}`} className="rounded-lg border border-line p-4 text-sm">
                <p className="font-semibold">{item.category}</p>
                <p className="break-all text-muted">
                  {item.name ? `${item.name} · ` : ""}
                  {item.email} · {item.notify_status}
                </p>
                <p className="mt-2 wrap-break-word whitespace-pre-wrap">{item.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-2xl">Recent activity</h2>
          <p className="mt-2 text-sm text-muted">Anonymous. No visitor name or email is attached.</p>
          {dashboard.activity.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No visits recorded yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {dashboard.activity.map((item) => (
                <li key={`${item.at}-${item.label}`} className="py-2 text-sm">
                  {item.label}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h2 className="font-display text-2xl">Notices</h2>
          <p className="mt-2 text-sm text-muted">Only subscribers, inquiries, and verified purchases. Not every visitor.</p>
          {dashboard.notices.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No notices stored yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {dashboard.notices.map((item) => (
                <li key={`${item.created_at}-${item.summary}`} className="py-2 text-sm">
                  {item.summary}
                  <span className="text-muted"> · {item.delivery_status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <QuestionBox />
    </div>
  );
}

function QuestionBox() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <section className="rounded-lg border border-line p-5">
      <h2 className="font-display text-2xl">Business questions</h2>
      <p className="mt-2 text-sm text-muted">
        Answers are calculated from the numbers above. No AI model is connected. This cannot change prices, send a
        campaign, issue a refund, or delete data.
      </p>
      <form
        className="mt-4 flex flex-col gap-3 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          setBusy(true);
          void answerBusinessQuestion({ data: { question } })
            .then((result) => setAnswer(result.access === "admin" ? result.answer : ""))
            .finally(() => setBusy(false));
        }}
      >
        <label className="sr-only" htmlFor="business-question">
          Question
        </label>
        <input
          id="business-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="How many people visited this week?"
          className="min-h-11 w-full rounded-md border border-line bg-ink px-3 text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-gold px-4 text-sm font-semibold text-on-gold"
        >
          {busy ? "Checking…" : "Ask"}
        </button>
      </form>
      {answer ? <p className="mt-4 text-sm text-ivory">{answer}</p> : null}
    </section>
  );
}

function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <article className="rounded-lg border border-line bg-ink-soft p-4">
      <p className="text-xs font-semibold tracking-widest text-muted uppercase">{label}</p>
      <p className={`mt-2 font-display wrap-break-word ${typeof value === "number" ? "text-3xl" : "text-lg"}`}>{value}</p>
      {note ? <p className="mt-2 text-xs text-muted">{note}</p> : null}
    </article>
  );
}

function ListBlock({ title, rows, empty }: { title: string; rows: { label: string; n: number }[]; empty: string }) {
  return (
    <section>
      <h2 className="font-display text-2xl">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
          {rows.map((row) => (
            <li key={row.label} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span className="break-all">{row.label}</span>
              <span className="text-muted">{row.n}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function labelOrNumber(value: number | "not_connected") {
  return value === "not_connected" ? "Not connected" : value;
}

function revenueLabel(value: "not_connected" | number | { currency: string | null; cents: number }[]) {
  if (value === "not_connected") return "Not connected";
  if (typeof value === "number") return value;
  if (value.length === 0) return 0;
  return value.map((row) => `${row.currency ?? "?"} ${(row.cents / 100).toFixed(2)}`).join(", ");
}
