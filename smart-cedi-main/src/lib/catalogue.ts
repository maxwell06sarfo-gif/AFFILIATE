import { createServerFn } from "@tanstack/react-start";
import { PRODUCTS, type Product } from "@/data/products";

type PublishedProduct = { slug: string; name: string; description: string; priceMinor: number; currency: string; photoUrl: string | null };

export const getPublishedProducts = createServerFn({ method: "GET" }).handler(async () => {
  const { affiliateFetch } = await import("./affiliate.server");
  const response = await affiliateFetch("/api/store/products");
  if (!response.ok) throw new Error("The product catalogue is temporarily unavailable.");
  const rows: PublishedProduct[] = await response.json();
  return rows.map((row): Product => {
    const editorial = PRODUCTS.find((product) => product.slug === row.slug);
    return {
      group: "Planning", featured: true, audience: [], features: [], steps: [], walkthrough: [],
      digital: "", printUse: "", demoVideo: null,
      ...editorial,
      slug: row.slug, name: row.name, description: row.description,
      summary: row.description, tagline: editorial?.tagline ?? row.description,
      cover: row.photoUrl ?? editorial?.cover ?? null,
      price: new Intl.NumberFormat("en-GH", { style: "currency", currency: row.currency }).format(row.priceMinor / 100),
      payhip: "/affiliate/checkout/" + encodeURIComponent(row.slug),
    };
  });
});
