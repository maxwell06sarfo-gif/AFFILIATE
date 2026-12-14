import { createFileRoute, Link } from "@tanstack/react-router";
import { FounderBlock } from "@/components/founder-block";
import { PageShell } from "@/components/layout/page-shell";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Smart Cedi" },
      {
        name: "description",
        content:
          "Smart Cedi helps Ghanaian university students make better decisions with their money, academics and student life.",
      },
    ],
  }),
  component: AboutPage,
});

const POINTS = [
  {
    title: "Purpose",
    body: "Give Ghanaian university students tools that are specific enough to use — not generic advice that assumes a salary, a quiet campus, or a different currency.",
  },
  {
    title: "Mission",
    body: "Help students make better decisions with their money, their academics and their student life, using products they can open on a phone or print and write in.",
  },
  {
    title: "Vision",
    body: "A generation of Ghanaian graduates who leave campus with a record of how they managed a semester and a cedi, not only a certificate.",
  },
];

function AboutPage() {
  return (
    <PageShell>
      <header className="mx-auto max-w-6xl px-5 py-14">
        <p className="text-xs font-semibold tracking-widest text-emerald-bright uppercase">About</p>
        <h1 className="mt-3 max-w-3xl font-display text-5xl">
          Better decisions, while you are still a student.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted">
          Smart Cedi focuses on Ghanaian university students. The work is practical: a main book, a workbook,
          semester trackers for both CGPA and CWA, and planners for the week, the day, the budget and — for those who
          sell — the sales.
        </p>
      </header>

      <section className="border-t border-line bg-ink-soft">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-14 md:grid-cols-3">
          {POINTS.map((point) => (
            <article key={point.title} className="rounded-lg border border-line bg-ink p-6">
              <h2 className="font-display text-2xl text-gold-bright">{point.title}</h2>
              <p className="mt-3 text-sm text-muted">{point.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-14">
        <h2 className="font-display text-3xl">What this is not</h2>
        <p className="mt-4 text-muted">
          Smart Cedi does not replace your university portal, your bank, or a licensed financial adviser. It does not
          promise grades or income. It gives you a structure for decisions you are already making, often without
          writing them down.
        </p>
        <p className="mt-4 text-muted">
          The downloadable products are sold on Payhip. The Student Hub is a separate planning app.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex min-h-11 items-center text-sm font-semibold text-gold-bright"
        >
          See the products
        </Link>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <FounderBlock />
        </div>
      </section>
    </PageShell>
  );
}
