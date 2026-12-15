import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { ProductCard } from "@/components/product-card";
import { getPublishedProducts } from "@/lib/catalogue";

export const Route = createFileRoute("/products/")({
  loader: () => getPublishedProducts(),
  head: () => ({ meta: [
    { title: "Shop Smart Cedi" },
    { name: "description", content: "Browse Smart Cedi guides, planners and trackers for Ghanaian students." },
  ] }),
  component: ProductsPage,
});

function ProductsPage() {
  const products = Route.useLoaderData();
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const groups = [...new Set(products.map((product) => product.group))];
  const query = search.trim().toLocaleLowerCase();
  const matches = products.filter((product) => (
    (!group || group === product.group)
    && (!query || [product.name, product.summary, product.group].some((value) => value.toLocaleLowerCase().includes(query)))
  ));

  return (
    <PageShell>
      <section className="store-section store-catalogue">
        <header className="store-page-intro">
          <p className="store-eyebrow">The Smart Cedi shop</p>
          <h1>Find your next <em>money move.</em></h1>
          <p>Practical digital tools made for student budgets and the goals you’re working toward.</p>
        </header>
        {products.length > 0 && (
          <div className="store-filter-row">
            <label className="store-search" id="search-products">
              <Search size={18} aria-hidden="true" /><span className="sr-only">Search products</span>
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search guides, planners…" />
            </label>
            <div className="store-filters" role="group" aria-label="Product categories">
              <button type="button" aria-pressed={group === null} onClick={() => setGroup(null)}>All products</button>
              {groups.map((category) => <button type="button" key={category} aria-pressed={group === category} onClick={() => setGroup(category)}>{category}</button>)}
            </div>
          </div>
        )}
        <div className="store-section-head store-list-heading"><h2>{group ?? "All products"}</h2><p role="status">{matches.length} {matches.length === 1 ? "digital tool" : "digital tools"}</p></div>
        {matches.length > 0 ? <div className="store-products-grid">{matches.map((product) => <ProductCard key={product.slug} product={product} />)}</div>
          : <p className="store-muted">{products.length ? "No products match your search and filters." : "No products are currently published."}</p>}
      </section>
    </PageShell>
  );
}
