import { ExternalLink } from "lucide-react";
import { recordEvent } from "@/lib/business/functions";

type BuyButtonProps = {
  href: string | null;
  price: string | null;
  prominent?: boolean;
  compact?: boolean;
  slug?: string;
};

export function BuyButton({ href, price, prominent = false, compact = false, slug }: BuyButtonProps) {
  if (!href) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm text-muted">
          Payhip link coming soon
        </p>
        <p className="text-sm text-muted">This product is not listed for purchase yet.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          if (!slug || window.localStorage.getItem("sc-consent") !== "accepted") return;
          const visitorKey = window.localStorage.getItem("sc-visitor");
          if (!visitorKey) return;
          void recordEvent({ data: { visitorKey, eventType: "checkout_start", path: window.location.pathname, productSlug: slug } });
        }}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-gold px-5 text-sm font-semibold text-on-gold transition-colors duration-200 hover:bg-gold-bright ${
          compact ? "w-full" : prominent ? "px-6" : ""
        }`}
      >
        Buy on Payhip
        {price ? <span className="font-medium">{price}</span> : null}
        <ExternalLink className="size-4" aria-hidden="true" />
      </a>
      <p className="text-sm text-muted">
        {price ? `${price} on Payhip. ` : "Price is shown on Payhip. "}
        Payment and download happen there, not on this site.
      </p>
    </div>
  );
}

