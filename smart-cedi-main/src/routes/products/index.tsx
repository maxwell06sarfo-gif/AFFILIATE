import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/layout/page-shell";
import { ProductCard } from "@/components/product-card";
import { GROUPS } from "@/data/products";
import { getPublishedProducts } from "@/lib/catalogue";

export const Route = createFileRoute("/products/")({
  loader: () => getPublishedProducts(),
  head: () => ({
    meta: [
      { title: "Products — Smart Cedi" },
      {
        name: "description",
        content:
          "Smart Cedi 2026 Edition, CGPA and CWA semester trackers, weekly, daily and budget planners, workbook and sales tracker.",
      },
    ],
  }),
  component: ProductsPage,
});

function ProductsPage() {
  const products = Route.useLoaderData();
  return (
    <PageShell>
      <header className="mx-auto max-w-6xl px-5 py-14">
        <p className="text-xs font-semibold tracking-widest text-emerald-bright uppercase">Collection</p>
        <h1 className="mt-3 font-display text-5xl">Products</h1>
        <p className="mt-4 max-w-2xl text-muted">
          Browse Smart Cedi products and buy through Payhip.
        </p>
      </header>

      {products.length === 0 && <p className="mx-auto max-w-6xl px-5 pb-14 text-muted">No products are currently published.</p>}
      {GROUPS.filter((group) => products.some((product) => product.group === group.id)).map((group) => (
        <section key={group.id} className="border-t border-line">
          <div className="mx-auto max-w-6xl px-5 py-12">
            <h2 className="font-display text-3xl">{group.title}</h2>
            <p className="mt-2 max-w-2xl text-sm text-muted">{group.lede}</p>
            <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {products.filter((product) => product.group === group.id).map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
          </div>
        </section>
      ))}
    </PageShell>
  );
}

