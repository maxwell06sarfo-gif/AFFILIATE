import { Logo } from "@/components/logo";

type ProductCoverProps = {
  name: string;
  group: string;
  cover?: string | null;
  className?: string;
};

export function ProductCover({ name, group, cover, className = "" }: ProductCoverProps) {
  if (cover) {
    return (
      <img
        src={cover}
        alt={`${name} official cover`}
        className={`w-full rounded-lg border border-line bg-ink object-contain ${className}`}
      />
    );
  }

  return (
    <div
      className={`relative flex aspect-3/4 flex-col justify-between overflow-hidden rounded-lg border border-line bg-ink p-5 ${className}`}
    >
      <div className="slash-panel absolute inset-0" aria-hidden="true" />
      <div className="relative flex items-start justify-between gap-3">
        <Logo decorative className="h-12 w-12" />
        <span className="rounded-sm border border-line-gold bg-ink/80 px-2 py-1 text-xs font-semibold tracking-widest text-gold-bright uppercase">
          Cover coming soon
        </span>
      </div>
      <div className="relative">
        <p className="text-xs font-semibold tracking-widest text-emerald-bright uppercase">{group}</p>
        <p className="mt-2 font-display text-2xl text-ivory">{name}</p>
        <p className="mt-3 text-sm text-muted">Official cover has not been uploaded yet.</p>
      </div>
    </div>
  );
}
