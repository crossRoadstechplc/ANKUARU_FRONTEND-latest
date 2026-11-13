import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useId, useMemo, useState, type ReactNode } from "react";

import { OfferFilters } from "@/features/marketplace/components/offer-filters";
import { regionLabel } from "@/features/marketplace/lib/commodity-labels";
import { filterMarketPosts } from "@/features/marketplace/lib/market-post-filters";
import type { CoffeeRegion, MarketPost, OfferSearch } from "@/features/marketplace/types/commodity";
import { cn } from "@/shared/lib/utils";

/** Listing types, chosen with the tabs above the results. */
export const OFFER_INTENTS = [
  { id: "all", label: "All opportunities" },
  { id: "sell", label: "Sell offers" },
  { id: "buy", label: "Buy requests" },
] as const;

const control =
  "h-11 w-full rounded-xl border border-t-border bg-t-surface px-3 text-sm text-t-ink outline-none transition focus:border-t-primary focus:ring-4 focus:ring-t-primary/10";

/**
 * The filter column: location, quantity, verified traders, then finer coffee
 * details. Commodity is picked with the pills above the results.
 */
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
  const id = useId();
  const [advanced, setAdvanced] = useState(false);
  // Locations that have listings under the other filters, plus the chosen one.
  const locations = useMemo(() => {
    const counts = new Map<CoffeeRegion, number>();
    for (const post of filterMarketPosts(posts, { ...filters, region: "all" }))
      if (post.region) counts.set(post.region, (counts.get(post.region) ?? 0) + 1);
    if (filters.region && filters.region !== "all" && !counts.has(filters.region))
      counts.set(filters.region, 0);
    return [...counts]
      .map(([region, count]) => ({ region, count, label: regionLabel(region) }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [posts, filters]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <SlidersHorizontal className="h-5 w-5 text-t-primary" aria-hidden />
            Filters
          </h2>
          <p className="mt-0.5 text-xs text-t-muted" aria-live="polite">
            {/* Keyed on the count so it pops each time the number changes. */}
            <span
              key={resultCount}
              className="inline-block font-semibold tabular-nums text-t-primary animate-in fade-in zoom-in-75 duration-300 motion-reduce:animate-none"
            >
              {resultCount.toLocaleString()}
            </span>{" "}
            {resultCount === 1 ? "listing matches" : "listings match"}
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="text-xs text-t-muted underline underline-offset-2 hover:text-t-primary"
        >
          Clear all
        </button>
      </div>

      <Field label="Location" htmlFor={`${id}-location`}>
        <Select
          id={`${id}-location`}
          value={filters.region ?? "all"}
          onChange={(value) => onChange({ ...filters, region: value as CoffeeRegion | "all" })}
        >
          <option value="all">All locations</option>
          {locations.map(({ region, label, count }) => (
            <option key={region} value={region}>
              {label} ({count})
            </option>
          ))}
        </Select>
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-t-ink">Quantity (kg)</legend>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={0}
            aria-label="Minimum quantity in kilograms"
            placeholder="Min"
            value={filters.qtyMin ?? ""}
            onChange={(event) => onChange({ ...filters, qtyMin: event.target.value })}
            className={cn(control, "min-w-0")}
          />
          <span className="text-t-muted" aria-hidden>
            –
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            aria-label="Maximum quantity in kilograms"
            placeholder="Max"
            value={filters.qtyMax ?? ""}
            onChange={(event) => onChange({ ...filters, qtyMax: event.target.value })}
            className={cn(control, "min-w-0")}
          />
        </div>
      </fieldset>

      <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm text-t-ink">
        <input
          type="checkbox"
          checked={filters.verified === "yes"}
          onChange={(event) =>
            onChange({ ...filters, verified: event.target.checked ? "yes" : "all" })
          }
          className="h-5 w-5 rounded accent-[var(--t-primary)]"
        />
        Verified traders only
      </label>

      <div className="border-t border-t-border pt-4">
        <button
          type="button"
          onClick={() => setAdvanced((value) => !value)}
          aria-expanded={advanced}
          className="flex min-h-10 w-full items-center justify-between text-sm font-semibold text-t-ink"
        >
          More filters
          <ChevronDown
            className={cn("h-4 w-4 text-t-muted transition-transform", advanced && "rotate-180")}
            aria-hidden
          />
        </button>
        {advanced && (
          <div className="mt-2">
            <OfferFilters
              filters={filters}
              onChange={onChange}
              resultCount={resultCount}
              showResultCount={false}
              hideCategory
              hideIntent
              hideRegion
              showAdvanced
            />
          </div>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-sm font-semibold text-t-ink">
        {label}
      </label>
      {children}
    </div>
  );
}

function Select({
  id,
  value,
  onChange,
  children,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(control, "appearance-none pr-9")}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-t-muted"
        aria-hidden
      />
    </div>
  );
}
