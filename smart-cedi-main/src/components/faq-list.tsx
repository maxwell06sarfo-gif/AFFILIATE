import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { FaqItem } from "@/data/faq";

export function FaqList({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="border-y border-line">
      {items.map((item, index) => {
        const isOpen = open === index;
        return (
          <div key={item.q} className="border-b border-line last:border-b-0">
            <button
              type="button"
              className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : index)}
            >
              <span>
                <span className="block text-xs font-semibold tracking-widest text-emerald-bright uppercase">
                  {item.topic}
                </span>
                <span className="mt-1 block font-display text-lg text-ivory">{item.q}</span>
              </span>
              <ChevronDown
                className={`size-5 shrink-0 text-gold transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>
            {isOpen ? <p className="max-w-3xl pb-5 text-muted">{item.a}</p> : null}
          </div>
        );
      })}
    </div>
  );
}
