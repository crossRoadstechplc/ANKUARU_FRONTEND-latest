import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { Reveal } from "@/shared/components/reveal";
import { CoffeeFilters } from "@/features/marketplace/components/coffee-filters";
import { CoffeeLotCard } from "@/features/marketplace/components/coffee-lot-card";
import { CoffeeLotPreview } from "@/features/marketplace/components/coffee-lot-preview";
import { EmptyState } from "@/features/marketplace/components/empty-state";
import { coffeeLots } from "@/features/marketplace/data/coffee-lots";
import { suppliers } from "@/features/marketplace/data/suppliers";
import { DEFAULT_FILTERS, filterAndSortLots } from "@/features/marketplace/lib/marketplace-filters";
import type { CoffeeLot, MarketplaceFilters } from "@/features/marketplace/types/marketplace";

type CoffeeMarketplaceProps = {
  filters: MarketplaceFilters;
  onFiltersChange: (next: MarketplaceFilters) => void;
  onRequestQuote: (lot: CoffeeLot) => void;
};

export function CoffeeMarketplace({
  filters,
  onFiltersChange,
  onRequestQuote,
}: CoffeeMarketplaceProps) {
  const [selected, setSelected] = useState<CoffeeLot | null>(null);

  const supplierMap = useMemo(() => new Map(suppliers.map((s) => [s.id, s])), []);

  const grades = useMemo(() => ["All", ...Array.from(new Set(coffeeLots.map((l) => l.grade)))], []);

  const lots = useMemo(() => filterAndSortLots(coffeeLots, filters, suppliers), [filters]);

  return (
    <section
      id="explore-coffee"
      className="scroll-mt-20 mx-auto max-w-7xl px-4 py-14 sm:px-6"
      aria-labelledby="marketplace-heading"
    >
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-t-ink/45">
              Featured coffee marketplace
            </p>
            <h2
              id="marketplace-heading"
              className="mt-2 font-display text-3xl font-bold text-t-primary sm:text-4xl"
            >
              Curated Ethiopian coffee lots
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-t-ink/65 sm:text-base">
              Browse listings with origin, grade, processing, volume, and indicative pricing.
            </p>
          </div>
          <Link to="/explore/offers" className="text-sm font-bold text-t-cta hover:underline">
            Explore offers →
          </Link>
        </div>
      </Reveal>

      <div className="mt-6">
        <CoffeeFilters filters={filters} onChange={onFiltersChange} grades={grades} />
      </div>

      <p className="mt-4 text-sm font-medium text-t-ink/55">
        {lots.length} lot{lots.length === 1 ? "" : "s"} shown
      </p>

      {lots.length === 0 ? (
        <div className="mt-4">
          <EmptyState onAction={() => onFiltersChange(DEFAULT_FILTERS)} />
        </div>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {lots.map((lot) => (
            <CoffeeLotCard
              key={lot.id}
              lot={lot}
              supplier={supplierMap.get(lot.supplierId)}
              onViewDetails={setSelected}
              onRequestQuote={onRequestQuote}
            />
          ))}
        </div>
      )}

      <CoffeeLotPreview
        lot={selected}
        supplier={selected ? supplierMap.get(selected.supplierId) : undefined}
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
        onRequestQuote={(lot) => {
          setSelected(null);
          onRequestQuote(lot);
        }}
      />
    </section>
  );
}
