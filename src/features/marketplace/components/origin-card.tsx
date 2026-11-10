import type { OriginInfo } from "@/features/marketplace/types/marketplace";

type OriginCardProps = {
  origin: OriginInfo;
  onExplore: (originId: OriginInfo["id"]) => void;
};

export function OriginCard({ origin, onExplore }: OriginCardProps) {
  return (
    <article className="ank-card overflow-hidden rounded-2xl bg-t-surface ring-1 ring-t-border">
      <img
        src={origin.imageUrl}
        alt={`${origin.name} coffee origin in ${origin.region}`}
        loading="lazy"
        decoding="async"
        className="aspect-[16/10] w-full object-cover"
      />
      <div className="p-4">
        <h3 className="font-display text-xl font-bold text-t-primary">{origin.name}</h3>
        <p className="mt-0.5 text-xs font-semibold text-t-ink/45">{origin.region}</p>
        <p className="mt-2 text-sm leading-relaxed text-t-ink/70">{origin.description}</p>
        <button
          type="button"
          onClick={() => onExplore(origin.id)}
          className="ank-btn mt-4 w-full rounded-xl bg-t-primary px-4 py-2.5 text-sm font-bold text-t-surface"
        >
          Explore
        </button>
      </div>
    </article>
  );
}
