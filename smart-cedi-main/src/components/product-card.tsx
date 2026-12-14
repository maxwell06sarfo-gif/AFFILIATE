import { Link } from "@tanstack/react-router";
import { ProductCover } from "@/components/product-cover";
import type { Product } from "@/data/products";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="flex flex-col rounded-lg border border-line bg-surface transition-colors duration-200 hover:border-line-gold">
      <Link to="/products/$slug" params={{ slug: product.slug }} className="block p-3">
        <ProductCover name={product.name} group={product.group} cover={product.cover} />
      </Link>
      <div className="flex flex-1 flex-col px-5 pb-5">
        <h3 className="font-display text-xl text-ivory">
          <Link to="/products/$slug" params={{ slug: product.slug }} className="hover:text-gold-bright">
            {product.name}
          </Link>
        </h3>
        <p className="mt-2 flex-1 text-sm text-muted">{product.summary}</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-gold-bright">
            {product.price ?? (product.payhip ? "Price on Payhip" : "Coming soon")}
          </span>
          <Link
            to="/products/$slug"
            params={{ slug: product.slug }}
            className="inline-flex min-h-11 items-center text-sm font-semibold text-ivory"
          >
            View product
          </Link>
        </div>
      </div>
    </article>
  );
}
