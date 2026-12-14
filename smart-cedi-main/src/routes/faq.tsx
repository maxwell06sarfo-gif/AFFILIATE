import { createFileRoute } from "@tanstack/react-router";
import { FaqList } from "@/components/faq-list";
import { PageShell } from "@/components/layout/page-shell";
import { FAQS } from "@/data/faq";
import { SITE } from "@/data/site";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Smart Cedi" },
      {
        name: "description",
        content:
          "Answers on Smart Cedi digital products, downloads, printing, Payhip, semester trackers, and CGPA versus CWA.",
      },
    ],
  }),
  component: FaqPage,
});

function FaqPage() {
  return (
    <PageShell>
      <header className="mx-auto max-w-3xl px-5 py-14">
        <p className="text-xs font-semibold tracking-widest text-emerald-bright uppercase">FAQ</p>
        <h1 className="mt-3 font-display text-5xl">Questions students actually ask</h1>
        <p className="mt-4 text-muted">
          Digital files, downloads, using them on a phone, printing, Payhip, the two semester trackers, and who the
          products are for.
        </p>
      </header>
      <div className="mx-auto max-w-3xl px-5 pb-16">
        <FaqList items={FAQS} />
        <p className="mt-8 text-sm text-muted">
          Still stuck? Email{" "}
          <a href={SITE.emailHref} className="text-ivory underline decoration-gold underline-offset-4">
            {SITE.email}
          </a>
          .
        </p>
      </div>
    </PageShell>
  );
}
