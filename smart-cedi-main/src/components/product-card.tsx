import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { ProductCover } from "@/components/product-cover";
import type { Product } from "@/data/products";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="store-card">
      <Link to="/products/$slug" params={{ slug: product.slug }} className="store-card-art" aria-label={"View " + product.name}>
        <ProductCover name={product.name} group={product.group} cover={product.cover} />
      </Link>
      <div className="store-card-copy">
        <p className="store-eyebrow">{product.group}</p>
        <h3><Link to="/products/$slug" params={{ slug: product.slug }}>{product.name}</Link></h3>
        <p className="store-card-description">{product.summary}</p>
        <div className="store-card-bottom">
          <strong>{product.price ?? (product.payhip ? "Price on Payhip" : "Coming soon")}</strong>
          <Link to="/products/$slug" params={{ slug: product.slug }} className="store-button">
            View product <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}
