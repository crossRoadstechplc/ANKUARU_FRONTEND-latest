import { Reveal } from "@/shared/components/reveal";
import { OriginCard } from "@/features/marketplace/components/origin-card";
import { origins } from "@/features/marketplace/data/origins";
import { scrollToSection } from "@/shared/lib/format";
import type { CoffeeOrigin, MarketplaceFilters } from "@/features/marketplace/types/marketplace";

type OriginExplorerProps = {
  filters: MarketplaceFilters;
  onFiltersChange: (next: MarketplaceFilters) => void;
};

export function OriginExplorer({ filters, onFiltersChange }: OriginExplorerProps) {
  const explore = (origin: CoffeeOrigin) => {
    onFiltersChange({ ...filters, origin, search: "" });
    scrollToSection("explore-coffee");
  };

  return (
    <section className="scroll-mt-20 bg-t-surface/60 py-14" aria-labelledby="origins-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <p className="text-xs font-bold uppercase tracking-widest text-t-ink/45">
            Explore coffee by origin
          </p>
          <h2
            id="origins-heading"
            className="mt-2 font-display text-3xl font-bold text-t-primary sm:text-4xl"
          >
            Ethiopian coffee regions
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-t-ink/65 sm:text-base">
            Select an origin to filter the marketplace listings.
          </p>
        </Reveal>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {origins.map((origin) => (
            <OriginCard key={origin.id} origin={origin} onExplore={explore} />
          ))}
        </div>
      </div>
    </section>
  );
}
