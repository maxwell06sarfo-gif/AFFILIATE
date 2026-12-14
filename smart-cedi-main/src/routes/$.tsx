import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/layout/page-shell";

export const Route = createFileRoute("/$")({
  head: () => ({
    meta: [{ title: "Page not found — Smart Cedi" }],
  }),
  component: NotFoundPage,
});

function NotFoundPage() {
  return (
    <PageShell>
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <p className="text-xs font-semibold tracking-widest text-gold-bright uppercase">404</p>
        <h1 className="mt-3 font-display text-4xl">This page is not part of Smart Cedi</h1>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-11 items-center rounded-md bg-gold px-5 text-sm font-semibold text-on-gold"
        >
          Back home
        </Link>
      </div>
    </PageShell>
  );
}
