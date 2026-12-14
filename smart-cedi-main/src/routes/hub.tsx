import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/layout/page-shell";
import { STUDENT_HUB_URL } from "@/data/site";

export const Route = createFileRoute("/hub")({
  head: () => ({
    meta: [
      { title: "Student Hub — Smart Cedi" },
      {
        name: "description",
        content:
          "The Smart Cedi Student Hub is the published planning app for Ghanaian university students.",
      },
    ],
  }),
  component: HubPage,
});

const LATER = [
  "A semester view that respects CGPA or CWA",
  "A week and a day you can update in the browser",
  "A money view that stays beside the academic plan",
];

function HubPage() {
  return (
    <PageShell>
      <header className="mx-auto max-w-3xl px-5 py-14">
        <p className="inline-flex min-h-8 items-center rounded-sm border border-line-gold px-3 text-xs font-semibold tracking-widest text-gold-bright uppercase">
          Live
        </p>
        <h1 className="mt-4 font-display text-5xl">Student Hub</h1>
        <p className="mt-4 text-lg text-muted">
          This page is the door to the published Smart Cedi Student Hub, a planning app in the browser for Ghanaian
          university students. The app is not built into this website. You can browse and buy here without an account.
          If the Hub asks a student to sign in, that account stays on the Hub and cannot see Smart Cedi’s private
          business data.
        </p>
      </header>

      <section className="border-t border-line bg-ink-soft">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl">What it will be</h2>
            <ul className="mt-6 space-y-4">
              {LATER.map((item) => (
                <li key={item} className="border-t border-line pt-4 text-ivory">
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-dashed border-line-gold bg-ink p-6">
            <p className="text-xs font-semibold tracking-widest text-emerald-bright uppercase">Published</p>
            <h2 className="mt-3 font-display text-3xl">Open Student Hub</h2>
            <p className="mt-3 text-sm text-muted">
              This opens the published Student Hub. It is separate from a Payhip download.
            </p>
            <a
              href={STUDENT_HUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex min-h-11 items-center rounded-md border border-line-gold px-5 text-sm font-semibold text-gold-bright hover:bg-surface"
            >
              Open Student Hub
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-14">
        <h2 className="font-display text-3xl">What you can use today</h2>
        <p className="mt-4 text-muted">
          The downloadable guides and planners are the live Smart Cedi products. They are separate from the Hub. A
          purchase does not create an app account.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex min-h-11 items-center rounded-md bg-gold px-5 text-sm font-semibold text-on-gold"
        >
          Browse the products
        </Link>
      </section>
    </PageShell>
  );
}
