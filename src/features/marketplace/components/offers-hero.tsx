import { LayoutGrid } from "lucide-react";

import { CategoryGlyph } from "@/features/marketplace/components/category-icon";
import { MarketplaceSearch } from "@/features/marketplace/components/marketplace-search";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import { cn } from "@/shared/lib/utils";
import type { CategoryId, OfferSearch } from "@/features/marketplace/types/commodity";

export function OffersHero({
  filters,
  onChange,
}: {
  filters: OfferSearch;
  onChange: (filters: OfferSearch) => void;
}) {
  return (
    <div>
      <div>
        <MarketplaceSearch
          initialQuery={filters.q ?? ""}
          filters={filters}
          onSearch={(q) => onChange({ ...filters, q })}
          placeholder="Search commodities, origins, grades, or suppliers…"
        />
      </div>
      <nav
        aria-label="Commodity shortcuts"
        className="mt-3 flex gap-2 overflow-x-auto pb-1 ank-rail"
      >
        <button
          type="button"
          aria-pressed={filters.category === "all"}
          onClick={() => onChange({ ...filters, category: "all", product: "all" })}
          className={cn(
            "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors",
            filters.category === "all"
              ? "border-t-primary bg-t-primary text-white"
              : "border-t-border bg-t-surface/90 text-t-ink hover:border-t-primary/40",
          )}
        >
          <LayoutGrid className="h-4 w-4" aria-hidden />
          All commodities
        </button>
        {CATEGORIES.map((category) => {
          const active = filters.category === category.id;
          return (
            <button
              key={category.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ ...filters, category: category.id, product: "all" })}
              className={cn(
                "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-medium transition-colors",
                active
                  ? "border-t-primary bg-t-primary text-white"
                  : "border-t-border/70 bg-t-surface/90 text-t-muted hover:border-t-primary/40 hover:text-t-primary",
              )}
            >
              <CategoryGlyph id={category.id} tinted={!active} className="text-base" />
              {category.name}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
