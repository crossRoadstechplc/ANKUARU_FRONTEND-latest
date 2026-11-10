import { ChevronDown, Search } from "lucide-react";
import { useId, useMemo, useState } from "react";

import { OfferFilters } from "@/features/marketplace/components/offer-filters";
import { COFFEE_REGIONS } from "@/features/marketplace/data/commodity-taxonomy";
import { filterMarketPosts } from "@/features/marketplace/lib/market-post-filters";
import { cn } from "@/shared/lib/utils";
import type { MarketPost, OfferSearch } from "@/features/marketplace/types/commodity";

/** Listing types, chosen with the tabs above the results. */
export const OFFER_INTENTS = [
  { id: "all", label: "All opportunities" },
  { id: "sell", label: "Sell offers" },
  { id: "buy", label: "Buy requests" },
] as const;

export function OffersSidebar({
  posts,
  filters,
  onChange,
  onReset,
  resultCount,
}: {
  /** The listings on show, before filtering; the counts come from these. */
  posts: MarketPost[];
  filters: OfferSearch;
  onChange: (filters: OfferSearch) => void;
  onReset: () => void;
  resultCount: number;
}) {
  const groupId = useId();
  const [regionQuery, setRegionQuery] = useState("");
  const [allRegions, setAllRegions] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const regionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const post of filterMarketPosts(posts, { ...filters, region: "all" }))
      if (post.region) counts[post.region] = (counts[post.region] ?? 0) + 1;
    return counts;
  }, [posts, filters]);
  // Origins are coffee-growing regions, so they only apply to coffee.
  const showOrigins = filters.category === "coffee" || filters.region !== "all";
  const matchingRegions = COFFEE_REGIONS.filter((region) =>
    region.name.toLowerCase().includes(regionQuery.toLowerCase()),
  );
  const regions =
    allRegions || regionQuery
      ? matchingRegions
      : matchingRegions.filter((region, index) => index < 5 || region.id === filters.region);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-semibold">Filters</h2>
        <button
          type="button"
          onClick={() => {
            setRegionQuery("");
            onReset();
          }}
          className="text-xs text-t-muted underline underline-offset-2 hover:text-t-primary"
        >
          Clear all
        </button>
      </div>
      {showOrigins && (
        <fieldset>
          <legend className="mb-2 text-xs font-semibold text-t-ink">Coffee origin</legend>
          <label className="mb-2 flex min-h-9 items-center gap-2 rounded-lg border border-t-border px-2.5 text-t-muted">
            <Search className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <input
              aria-label="Search origins in filters"
              placeholder="Search origin…"
              value={regionQuery}
              onChange={(event) => setRegionQuery(event.target.value)}
              className="min-w-0 w-full bg-transparent py-2 text-xs text-t-ink outline-none"
            />
          </label>
          <label className="flex min-h-8 cursor-pointer items-center gap-2.5 px-2 text-xs">
            <input
              type="radio"
              name={`${groupId}-region`}
              checked={filters.region === "all"}
              onChange={() => onChange({ ...filters, region: "all" })}
              className="h-3.5 w-3.5 accent-[var(--t-primary)]"
            />
            All origins
          </label>
          {regions.map((region) => (
            <label
              key={region.id}
              className={cn(
                "flex min-h-8 cursor-pointer items-center gap-2.5 px-2 text-xs",
                !regionCounts[region.id] && filters.region !== region.id && "text-t-muted",
              )}
            >
              <input
                type="radio"
                name={`${groupId}-region`}
                checked={filters.region === region.id}
                onChange={() => onChange({ ...filters, region: region.id })}
                className="h-3.5 w-3.5 accent-[var(--t-primary)]"
              />
              <span className="flex-1">{region.name}</span>
              <span className="rounded-md bg-t-bg px-1.5 py-0.5 text-[10px] tabular-nums text-t-muted">
                {regionCounts[region.id] ?? 0}
              </span>
            </label>
          ))}
          {regions.length === 0 && (
            <p className="py-2 text-xs text-t-muted">No matching origins.</p>
          )}
          {!regionQuery && (
            <button
              type="button"
              onClick={() => setAllRegions((value) => !value)}
              aria-expanded={allRegions}
              className="mt-1 min-h-8 px-2 text-xs font-medium text-t-primary"
            >
              {allRegions ? "Show fewer origins" : "Show more origins"}
            </button>
          )}
        </fieldset>
      )}
      <div className={cn(showOrigins && "border-t border-t-border pt-4")}>
        <OfferFilters
          filters={filters}
          onChange={onChange}
          resultCount={resultCount}
          showResultCount={false}
          hideCategory
          hideIntent
          hideRegion
          showAdvanced={advanced}
        />
        <button
          type="button"
          onClick={() => setAdvanced((value) => !value)}
          aria-expanded={advanced}
          className="mt-3 flex min-h-10 w-full items-center justify-between text-xs font-semibold text-t-primary"
        >
          {advanced ? "Fewer filters" : "More filters"}
          <ChevronDown className={cn("h-4 w-4", advanced && "rotate-180")} aria-hidden />
        </button>
      </div>
    </div>
  );
}
