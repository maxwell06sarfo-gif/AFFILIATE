import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Download, GraduationCap, ShieldCheck, ShoppingBag } from "lucide-react";
import { EmailCapture } from "@/components/email-capture";
import { FounderBlock } from "@/components/founder-block";
import { PageShell } from "@/components/layout/page-shell";
import { ProductCard } from "@/components/product-card";
import { ProductCover } from "@/components/product-cover";
import { getPublishedProducts } from "@/lib/catalogue";
import { STUDENT_HUB_URL } from "@/data/site";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Smart Cedi | Money tools for student life" },
      { name: "description", content: "Practical digital guides, planners and trackers for students in Ghana." },
    ],
  }),
  loader: () => getPublishedProducts(),
  component: Home,
});

const steps = [
  { icon: ShoppingBag, title: "Choose your tool", text: "Pick a guide, planner or tracker that fits what you need right now." },
  { icon: ShieldCheck, title: "Pay securely", text: "Complete your purchase through Payhip." },
  { icon: Download, title: "Download and start", text: "Follow the download instructions after checkout and put your plan to work." },
];

const answers = [
  { question: "Are these physical books?", answer: "Smart Cedi products are digital. Find the format and usage details on each product page." },
  { question: "How do I receive my download?", answer: "Payhip provides download instructions after your purchase." },
  { question: "Can I use the trackers on my phone?", answer: "Check the digital use information on the product page for format and device guidance." },
];

function Home() {
  const products = Route.useLoaderData();
  const featured = products.filter((product) => product.featured).slice(0, 3);
  const picks = featured.length ? featured : products.slice(0, 3);
  const hero = picks[0];

  return (
    <PageShell>
      <section className="store-hero">
        <div className="store-hero-copy">
          <p className="store-eyebrow store-kicker">Money skills for student life</p>
          <h1>Make smarter money decisions <em>while you’re still in school.</em></h1>
          <p className="store-hero-description">
            Practical digital guides and trackers for Ghanaian students who want to budget better,
            save consistently and plan the semester ahead.
          </p>
          <div className="store-actions">
            <Link to="/products" className="store-button">Explore the shop <ArrowRight aria-hidden="true" size={18} /></Link>
            <a href="#how" className="store-text-link">See how it works</a>
          </div>
          <ul className="store-trust">
            <li><Download aria-hidden="true" size={16} /> Digital downloads</li>
            <li><ShieldCheck aria-hidden="true" size={16} /> Secure via Payhip</li>
          </ul>
        </div>
        <div className="store-hero-art">
          <div className="store-orbit store-orbit-wide" aria-hidden="true" />
          <div className="store-orbit store-orbit-tall" aria-hidden="true" />
          <div className="store-floating-note" aria-hidden="true">Save first <strong>Spend after</strong></div>
          {hero ? (
            <Link to="/products/$slug" params={{ slug: hero.slug }} className="store-hero-cover" aria-label={"View " + hero.name}>
              <ProductCover name={hero.name} group={hero.group} cover={hero.cover} priority />
            </Link>
          ) : (
            <div className="store-hero-cover" aria-hidden="true">
              <ProductCover name="Your money. Your move." group="Smart Cedi" />
            </div>
          )}
        </div>
      </section>

      <section className="store-section" aria-labelledby="featured-heading">
        <div className="store-section-head">
          <div><p className="store-eyebrow">Start here</p><h2 id="featured-heading">Tools for real student money.</h2></div>
          <Link to="/products" className="store-text-link">See all products <ArrowRight aria-hidden="true" size={18} /></Link>
        </div>
        {picks.length ? <div className="store-products-grid">{picks.map((product) => <ProductCard key={product.slug} product={product} />)}</div>
          : <p className="store-muted">No products are currently published.</p>}
      </section>

      <section id="how" className="store-how" aria-labelledby="how-heading">
        <div className="store-section">
          <div className="store-section-head"><div>
            <p className="store-eyebrow">How it works</p>
            <h2 id="how-heading">From “I’m broke again”<br />to a plan that works.</h2>
          </div></div>
          <ol className="store-steps">
            {steps.map(({ icon: Icon, title, text }) => <li key={title}>
              <Icon aria-hidden="true" size={22} /><h3>{title}</h3><p>{text}</p>
            </li>)}
          </ol>
        </div>
      </section>

      <section className="store-section store-faq-news" id="faq">
        <div>
          <p className="store-eyebrow">Quick answers</p><h2>Good to know.</h2>
          <div className="store-answers">
            {answers.map(({ question, answer }) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
          </div>
          <Link to="/faq" className="store-text-link">Read all FAQs <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        <div className="store-news">
          <p className="store-eyebrow">The Smart Cedi note</p><h2>Practical tips for student life.</h2>
          <p className="store-muted">Get money and planning resources for Ghanaian university students.</p>
          <EmailCapture source="homepage" />
        </div>
      </section>

      <section id="founder" className="store-section store-founder"><FounderBlock /></section>
      <section className="store-section store-hub">
        <div><p className="store-eyebrow">Student Hub</p><h2>Keep your semester in view.</h2></div>
        <a href={STUDENT_HUB_URL} target="_blank" rel="noopener noreferrer" className="store-button store-secondary">
          <GraduationCap size={18} aria-hidden="true" /> Open Student Hub
        </a>
      </section>
    </PageShell>
  );
}
