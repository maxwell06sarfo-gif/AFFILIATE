import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, Eye, MonitorSmartphone, Printer, ShieldCheck } from "lucide-react";
import { BuyButton } from "@/components/buy-button";
import { PageShell } from "@/components/layout/page-shell";
import { ProductCard } from "@/components/product-card";
import { ProductCover } from "@/components/product-cover";
import { previewsFor } from "@/data/products";
import { getPublishedProducts } from "@/lib/catalogue";
 

export const Route = createFileRoute("/products/$slug")({
  loader: async ({ params }) => {
    const products = await getPublishedProducts();
    return {
      product: products.find((item) => item.slug === params.slug) ?? null,
      related: products.filter((item) => item.slug !== params.slug).slice(0, 3),
    };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData?.product ? `${loaderData.product.name} — Smart Cedi` : "Product — Smart Cedi",
      },
      {
        name: "description",
        content: loaderData?.product?.summary ?? "Smart Cedi product",
      },
    ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { product, related } = Route.useLoaderData();

  if (!product) {
    return (
      <PageShell>
        <div className="mx-auto max-w-xl px-5 py-24 text-center">
          <h1 className="font-display text-4xl">That product is not in the collection</h1>
          <Link
            to="/products"
            className="mt-6 inline-flex min-h-11 items-center text-sm font-semibold text-gold-bright"
          >
            Back to products
          </Link>
        </div>
      </PageShell>
    );
  }

 
  const previews = previewsFor(product.slug);

  return (
    <PageShell>
      <section className="store-section store-product-detail">
        <Link to="/products" className="store-text-link store-detail-back"><ArrowLeft size={16} aria-hidden="true" /> Back to all products</Link>
        <div className="store-detail-grid">
          <div className="store-detail-art">
            <ProductCover name={product.name} group={product.group} cover={product.cover} priority />
            {(previews.length > 0 || product.demoVideo) && <a href="#product-previews" className="store-text-link"><Eye size={17} aria-hidden="true" /> Preview product</a>}
          </div>
          <div className="store-detail-copy">
            <p className="store-eyebrow">{product.group} · Digital download</p>
            <h1>{product.name}</h1>
            <p className="store-detail-summary">{product.tagline}</p>
            <div className="store-detail-buy">
              <BuyButton href={product.payhip} price={product.price} slug={product.slug} prominent />
            </div>
            {product.payhip && <ul className="store-trust">
              <li><ShieldCheck aria-hidden="true" size={16} /> Secure checkout</li>
              <li><Download aria-hidden="true" size={16} /> Download via Payhip</li>
            </ul>}
          </div>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-3xl px-5 py-14">
          <h2 className="font-display text-3xl">About this product</h2>
          <p className="mt-4 text-muted">{product.description}</p>
        </div>
      </section>

      {product.audience.length > 0 && (
      <section className="border-t border-line bg-ink-soft">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="font-display text-3xl">Who it is for</h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {product.audience.map((item) => (
              <li key={item} className="rounded-lg border border-line bg-ink p-5 text-sm text-ivory">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>
      )}

      {product.features.length > 0 && (
      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="font-display text-3xl">Key features</h2>
          <dl className="mt-6 grid gap-6 md:grid-cols-2">
            {product.features.map((feature) => (
              <div key={feature.title} className="border-t border-line pt-4">
                <dt className="font-display text-xl">{feature.title}</dt>
                <dd className="mt-2 text-sm text-muted">{feature.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      )}

      {product.steps.length > 0 && (
      <section className="border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="font-display text-3xl">How it works</h2>
          <ol className="mt-6 grid gap-6 md:grid-cols-2">
            {product.steps.map((step, index) => (
              <li key={step.title} className="rounded-lg border border-line bg-ink p-5">
                <p className="font-display text-gold">0{index + 1}</p>
                <h3 className="mt-2 font-display text-xl">{step.title}</h3>
                <p className="mt-2 text-sm text-muted">{step.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      )}

      {(product.demoVideo || previews.length > 0) && (
        <section id="product-previews" className="border-t border-line [scroll-margin-top:5rem]">
          <div className="store-section">
            <div className="store-section-head"><div><p className="store-eyebrow">A closer look</p><h2>Preview the product.</h2></div></div>
            {product.demoVideo && (
              <video className="mb-6 w-full max-w-xl rounded-lg border border-line bg-black" controls playsInline preload="metadata"
                aria-label={product.name + " product walkthrough"}>
                <source src={product.demoVideo} type="video/mp4" />
              </video>
            )}
            {previews.length > 0 && <div className="store-preview-track" tabIndex={0} role="region" aria-label="Product preview pages">
              {previews.map((preview) => <figure key={preview.src} className="overflow-hidden rounded-md border border-line bg-ink">
                <img src={preview.src} alt={product.name + " — " + preview.label} loading="lazy" className="w-full bg-ivory object-contain" />
                <figcaption className="border-t border-line px-4 py-3 text-sm text-ivory">{preview.label}</figcaption>
              </figure>)}
            </div>}
          </div>
        </section>
      )}

      {Boolean(product.digital || product.printUse) && (
      <section className="border-t border-line bg-ink-soft">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-14 md:grid-cols-2">
          <article className="rounded-lg border border-line bg-ink p-6">
            <MonitorSmartphone className="size-6 text-emerald-bright" aria-hidden="true" />
            <h2 className="mt-4 font-display text-2xl">Digital use</h2>
            <p className="mt-3 text-sm text-muted">{product.digital}</p>
          </article>
          <article className="rounded-lg border border-line bg-ink p-6">
            <Printer className="size-6 text-gold" aria-hidden="true" />
            <h2 className="mt-4 font-display text-2xl">Print use</h2>
            <p className="mt-3 text-sm text-muted">{product.printUse}</p>
          </article>
        </div>
      </section>
      )}

      <section className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 py-14 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-3xl">Ready when the file is.</h2>
            <p className="mt-2 text-sm text-muted">{product.summary}</p>
          </div>
          <BuyButton href={product.payhip} price={product.price} slug={product.slug} />
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-line bg-ink-soft">
          <div className="store-section">
            <div className="store-section-head"><h2>Related products</h2></div>
            <div className="store-products-grid">{related.map((item) => <ProductCard key={item.slug} product={item} />)}</div>
          </div>
        </section>
      )}
      {product.payhip && <div className="store-mobile-buy">
        <BuyButton href={product.payhip} price={product.price} slug={product.slug} compact />
      </div>}
    </PageShell>
  );
}
