import { createFileRoute, Link } from "@tanstack/react-router";
import { MonitorSmartphone, Printer } from "lucide-react";
import { BuyButton } from "@/components/buy-button";
import { PageShell } from "@/components/layout/page-shell";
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
      <section className="mx-auto grid max-w-6xl items-start gap-10 px-5 py-14 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <ProductCover name={product.name} group={product.group} cover={product.cover} />
        <div>
          <p className="text-xs font-semibold tracking-widest text-emerald-bright uppercase">{product.group}</p>
          <h1 className="mt-3 font-display text-5xl">{product.name}</h1>
          <p className="mt-4 text-lg text-muted">{product.tagline}</p>
          <div className="mt-6">
            <BuyButton href={product.payhip} price={product.price} slug={product.slug} prominent />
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

      {Boolean(product.demoVideo || previews.length || product.walkthrough.length) && (
      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="font-display text-3xl">Walkthrough</h2>
          {product.demoVideo ? (
            <div className="mt-6">
              <video
                className="mx-auto w-full max-w-xl rounded-lg border border-line bg-black"
                controls
                playsInline
                preload="metadata"
                aria-label={`${product.name} product walkthrough`}
              >
                <source src={product.demoVideo} type="video/mp4" />
              </video>
            </div>
          ) : null}
          {previews.length > 0 ? (
            <div className={`${product.demoVideo ? "mt-8" : "mt-6"} grid gap-4 sm:grid-cols-2 lg:grid-cols-3`}>
              {previews.map((preview) => (
                <figure key={preview.src} className="overflow-hidden rounded-lg border border-line bg-ink">
                  <img
                    src={preview.src}
                    alt={`${product.name} — ${preview.label}`}
                    className="w-full bg-ivory object-contain"
                  />
                  <figcaption className="border-t border-line px-4 py-3 text-sm text-ivory">{preview.label}</figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <>
              <p className="mt-3 max-w-2xl text-sm text-muted">
                These frames are reserved for the real page previews. They are labelled so they are not mistaken for
                the finished product art.
              </p>
              <div className="mt-8 grid gap-4 md:grid-cols-3">
                {product.walkthrough.map((frame, index) => (
                  <figure key={frame.label} className="overflow-hidden rounded-lg border border-dashed border-line-gold">
                    <div className="flex aspect-4/3 flex-col justify-between bg-ink-soft p-4">
                      <span className="text-xs font-semibold tracking-widest text-gold-bright uppercase">
                        Preview {index + 1} — upload coming
                      </span>
                      <span className="font-display text-2xl">{frame.label}</span>
                    </div>
                    <figcaption className="border-t border-line px-4 py-3 text-sm text-muted">{frame.detail}</figcaption>
                  </figure>
                ))}
              </div>
            </>
          )}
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
      <section className="border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="font-display text-2xl">Related products</h2>
          <ul className="mt-4 divide-y divide-line">
            {related.map((item) => (
              <li key={item.slug} className="flex items-center justify-between gap-4 py-3">
                <span className="text-sm">{item.name}</span>
                <Link
                  to="/products/$slug"
                  params={{ slug: item.slug }}
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-gold-bright"
                >
                  View
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      )}
    </PageShell>
  );
}

