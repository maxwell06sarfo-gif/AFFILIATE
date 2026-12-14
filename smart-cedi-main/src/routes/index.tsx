import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, GraduationCap, Wallet, Compass } from "lucide-react";
import { EmailCapture } from "@/components/email-capture";
import { FounderBlock } from "@/components/founder-block";
import { Logo } from "@/components/logo";
import { PageShell } from "@/components/layout/page-shell";
import { ProductCard } from "@/components/product-card";
import { getPublishedProducts } from "@/lib/catalogue";
import { STUDENT_HUB_URL } from "@/data/site";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Smart Cedi — Money, academics and student life" },
      {
        name: "description",
        content:
          "Official Smart Cedi website. Guides and planners that help Ghanaian university students make better decisions with money, grades and the week ahead.",
      },
    ],
  }),
  loader: () => getPublishedProducts(),
  component: Home,
});

const PILLARS = [
  {
    icon: Wallet,
    title: "Money",
    body: "See what comes in, what leaves, and what is worth keeping — in cedis, at a student scale.",
  },
  {
    icon: GraduationCap,
    title: "Academics",
    body: "A semester and a week you can follow, including the difference between CGPA and CWA.",
  },
  {
    icon: Compass,
    title: "Student life",
    body: "Lectures, transport, data, giving and the rest of the week, planned as one life rather than three apps.",
  },
];

const REASONS = [
  {
    n: "01",
    title: "Built for a Ghanaian campus",
    body: "Allowance, Mobile Money, data, transport and giving are part of the design. This is not a renamed foreign planner.",
  },
  {
    n: "02",
    title: "Money and school in one system",
    body: "The book, the workbook, the budget and the semester trackers are meant to be used together, or one at a time.",
  },
  {
    n: "03",
    title: "Phone first, paper when you want it",
    body: "Every released product is a PDF. Use it on a screen, or print the pages and write.",
  },
  {
    n: "04",
    title: "A straight checkout",
    body: "Released products go to their real Payhip pages. If a link is not ready, the page says so.",
  },
];

function Home() {
  const products = Route.useLoaderData();
  const featured = products.filter((product) => product.featured);

  return (
    <PageShell>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <p className="text-xs font-semibold tracking-widest text-emerald-bright uppercase">
            For Ghanaian university students
          </p>
          <h1 className="mt-4 font-display text-5xl text-ivory sm:text-6xl">
            Decide better with your money, your semester and your week.
          </h1>
          <div className="mt-5 h-0.5 w-12 bg-gold" />
          <p className="mt-6 max-w-xl text-lg text-muted">
            Smart Cedi is a set of practical guides and planners for students who want a clearer picture of their
            money, their academics and the life happening around both.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/products"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-gold px-5 text-sm font-semibold text-on-gold transition-colors duration-200 hover:bg-gold-bright"
            >
              Explore the collection
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <a
              href="#what"
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-line-gold px-5 text-sm font-semibold text-gold-bright transition-colors duration-200 hover:bg-surface"
            >
              What Smart Cedi is
            </a>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md">
          <div className="slash-panel absolute -inset-3 rounded-lg" aria-hidden="true" />
          <div className="relative rounded-lg border border-line-gold bg-ink p-8">
            <Logo className="mx-auto h-64 w-64 sm:h-80 sm:w-80" />
            <p className="mt-4 text-center text-xs font-semibold tracking-widest text-gold-bright uppercase">
              Official mark
            </p>
          </div>
        </div>
      </section>

      <section id="what" className="border-t border-line bg-ink-soft">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
          <p className="text-xs font-semibold tracking-widest text-gold-bright uppercase">What it is</p>
          <h2 className="mt-3 max-w-2xl font-display text-4xl">
            A student system for decisions that do not wait until after graduation.
          </h2>
          <p className="mt-4 max-w-2xl text-muted">
            Smart Cedi is not a bank, a results portal or a motivational poster. It is a small range of digital
            products — a main book, a workbook, semester trackers and planners — written so a Ghanaian university
            student can use them this week.
          </p>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {PILLARS.map((pillar) => (
              <article key={pillar.title} className="rounded-lg border border-line bg-ink p-6">
                <pillar.icon className="size-6 text-gold" aria-hidden="true" />
                <h3 className="mt-4 font-display text-2xl">{pillar.title}</h3>
                <p className="mt-2 text-sm text-muted">{pillar.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="products" className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-widest text-emerald-bright uppercase">Featured</p>
            <h2 className="mt-3 font-display text-4xl">Start with these</h2>
          </div>
          <Link to="/products" className="inline-flex min-h-11 items-center text-sm font-semibold text-gold-bright">
            All products
          </Link>
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {featured.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </section>

      <section id="why" className="border-t border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-widest text-gold-bright uppercase">Why Smart Cedi</p>
            <h2 className="mt-3 font-display text-4xl">Built for the week you actually have.</h2>
            <p className="mt-4 text-muted">
              Most money advice assumes a salary and a quiet calendar. Most academic planners ignore the cedi entirely.
              Smart Cedi keeps both in view, because that is how the semester actually works.
            </p>
          </div>
          <ol className="lg:col-span-7">
            {REASONS.map((reason) => (
              <li key={reason.n} className="grid grid-cols-[auto_1fr] gap-4 border-t border-line py-5">
                <span className="font-display text-gold">{reason.n}</span>
                <div>
                  <h3 className="font-display text-xl">{reason.title}</h3>
                  <p className="mt-1 text-sm text-muted">{reason.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
        <p className="text-xs font-semibold tracking-widest text-emerald-bright uppercase">For students</p>
        <h2 className="mt-3 max-w-3xl font-display text-4xl">
          You are not behind because you lack discipline quotes. You lack a page that fits the life.
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            { k: "This week", v: "A plan for lectures, tasks and the money that will move." },
            { k: "This semester", v: "Courses, consistency, and a CGPA or CWA record that matches your school." },
            { k: "This year", v: "A book and a workbook that turn advice into a dated plan." },
          ].map((item) => (
            <article key={item.k} className="rounded-lg border border-line p-6">
              <p className="font-display text-2xl text-gold-bright">{item.k}</p>
              <p className="mt-2 text-sm text-muted">{item.v}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-t border-line bg-ink-soft">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-widest text-gold-bright uppercase">Preview</p>
              <h2 className="mt-3 font-display text-4xl">The full range</h2>
              <p className="mt-3 max-w-xl text-sm text-muted">
                Official covers for the full Smart Cedi range.
              </p>
            </div>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        </div>
      </section>

      <section id="founder" className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
        <FounderBlock />
      </section>

      <section className="border-t border-line">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-16 lg:grid-cols-[1.4fr_1fr] lg:py-20">
          <div>
            <p className="text-xs font-semibold tracking-widest text-emerald-bright uppercase">Student Hub</p>
            <h2 className="mt-3 font-display text-4xl">The Student Hub is live.</h2>
            <p className="mt-4 max-w-xl text-muted">
              The Smart Cedi Student Hub is the planning app in the browser. Open it from here. Buying a PDF does not
              log you into the Hub.
            </p>
          </div>
          <a
            href={STUDENT_HUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-line-gold px-5 text-sm font-semibold text-gold-bright hover:bg-surface"
          >
            <GraduationCap className="size-4" aria-hidden="true" />
            Open Student Hub
          </a>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="text-xs font-semibold tracking-widest text-gold-bright uppercase">Updates</p>
            <h2 className="mt-3 font-display text-4xl">Welcome to Smart Cedi</h2>
            <p className="mt-4 max-w-xl text-muted">
              Get useful money and university planning resources designed for Ghanaian university students.
            </p>
          </div>
          <EmailCapture source="homepage" />
        </div>
      </section>

      <section className="bg-gold text-on-gold">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 py-14 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-3xl">Pick the product that matches this semester.</h2>
            <p className="mt-2 text-sm">Every product checks out on Payhip.</p>
          </div>
          <Link
            to="/products"
            className="inline-flex min-h-11 items-center rounded-md bg-ink px-5 text-sm font-semibold text-ivory"
          >
            Browse products
          </Link>
        </div>
      </section>
    </PageShell>
  );
}

