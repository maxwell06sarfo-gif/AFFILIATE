import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/layout/page-shell";
import { SITE } from "@/data/site";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy — Smart Cedi" },
      {
        name: "description",
        content: "How Smart Cedi handles visits, email, and contact messages.",
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <PageShell>
      <article className="mx-auto max-w-3xl px-5 py-14">
        <p className="text-xs font-semibold tracking-widest text-emerald-bright uppercase">Privacy</p>
        <h1 className="mt-3 font-display text-5xl">Privacy notice</h1>
        <div className="mt-8 space-y-8 text-muted">
          <section>
            <h2 className="font-display text-2xl text-ivory">What you can do without an account</h2>
            <p className="mt-3">
              The public site, product pages, and Payhip checkout do not require a Smart Cedi account. The Student Hub
              is a separate published app. If that app asks a student to sign in, that account is not this shop’s admin
              account and cannot see other customers or business numbers.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ivory">Analytics</h2>
            <p className="mt-3">
              If you accept the banner, the site stores an anonymous visitor key in this browser and records the page,
              product, device size, campaign tags in the link, and the country only when the host already provides it.
              Decline and nothing is recorded. The key is not your name, email, or phone number.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ivory">Email</h2>
            <p className="mt-3">
              A newsletter address is stored only if you type it and tick consent. Interests are optional. You can
              unsubscribe from any marketing email. The shop inbox is {SITE.email}. A future domain address can replace
              it without rebuilding the site. Marketing mail is not sent until an email provider is connected.
            </p>
            <Link to="/unsubscribe" search={{ token: "" }} className="mt-3 inline-flex min-h-11 items-center text-gold-bright">
              Unsubscribe
            </Link>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ivory">Contact messages and purchases</h2>
            <p className="mt-3">
              Contact form messages are stored for the shop owner and are not published. Payhip handles payment.
              Completed purchases are stored here only after Payhip sends a verified notice. Until that connection
              exists, this site does not invent orders or revenue.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-ivory">Who can see it</h2>
            <p className="mt-3">
              Visitor counts, subscriber addresses, and messages are limited to the verified Smart Cedi administrator.
              They are not shown on the public site. Questions to the admin assistant, when used, are read-only: they
              cannot change prices, send a campaign, or delete records.
            </p>
          </section>
        </div>
      </article>
    </PageShell>
  );
}
