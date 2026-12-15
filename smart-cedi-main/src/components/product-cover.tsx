type ProductCoverProps = {
  name: string;
  group: string;
  cover?: string | null;
  className?: string;
  priority?: boolean;
};

export function ProductCover({ name, group, cover, className = "", priority = false }: ProductCoverProps) {
  if (cover) {
    return <img src={cover} alt={name + " cover"} loading={priority ? "eager" : "lazy"} decoding="async"
      fetchPriority={priority ? "high" : undefined} className={"store-cover store-cover-image " + className} />;
  }

  const tone = group.toLowerCase().split("").reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 4;
  return (
    <div className={"store-cover store-cover-fallback store-cover-tone-" + tone + " " + className} aria-hidden="true">
      <div className="store-cover-top">Smart Cedi</div>
      <div className="store-cover-art"><span>GH₵</span></div>
      <div><strong>{name}</strong><small>Your money · Your move</small></div>
    </div>
  );
}
