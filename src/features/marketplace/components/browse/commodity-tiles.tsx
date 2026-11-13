import { ArrowRight } from "lucide-react";

import { CategoryBadge } from "@/features/marketplace/components/category-icon";
import type { CategoryId } from "@/features/marketplace/types/commodity";

export type CommodityTile = { id: CategoryId; name: string; count: number };

/**
 * The second step of the marketplace: a prompt and one large tile per commodity
 * with listings on the chosen side. Picking a tile shows its listings.
 */
export function CommodityTiles({
  commodities,
  buying,
  onPick,
}: {
  commodities: CommodityTile[];
  /** True when the visitor wants to buy (they browse sell offers). */
  buying: boolean;
  onPick: (id: CategoryId) => void;
}) {
  const unit = buying ? "offer" : "request";
  return (
    <section
      aria-labelledby="commodity-step"
      className="mx-auto mt-10 max-w-4xl text-center animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none sm:mt-12"
    >
      <h2 id="commodity-step" className="font-display text-2xl font-bold text-t-ink sm:text-3xl">
        {buying ? "What do you want to buy?" : "What do you want to sell?"}
      </h2>
      <p className="mt-1 text-sm text-t-muted">
        Pick a commodity to see {buying ? "what sellers are offering" : "what buyers need"}.
      </p>

      {commodities.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-t-border bg-t-surface px-6 py-10 text-center text-sm text-t-muted">
          No {unit}s right now. New ones show up here as soon as they're posted.
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {commodities.map((commodity, index) => (
            <button
              key={commodity.id}
              type="button"
              onClick={() => onPick(commodity.id)}
              style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
              className="group flex flex-col items-center gap-3 rounded-2xl border-2 border-t-border bg-t-surface px-5 py-7 text-center shadow-[var(--ank-elev)] transition-all duration-200 animate-in fade-in zoom-in-95 fill-mode-both hover:-translate-y-1 hover:border-t-primary hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary active:scale-[0.97] motion-reduce:animate-none sm:py-10"
            >
              <CategoryBadge
                id={commodity.id}
                className="h-14 w-14 text-3xl transition-transform duration-200 group-hover:scale-110"
              />
              <span className="font-semibold leading-snug text-t-ink">{commodity.name}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-t-soft px-2.5 py-0.5 text-xs font-semibold tabular-nums text-t-primary">
                {commodity.count} {commodity.count === 1 ? unit : `${unit}s`}
                <ArrowRight
                  className="h-3 w-3 -translate-x-0.5 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100"
                  aria-hidden
                />
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
