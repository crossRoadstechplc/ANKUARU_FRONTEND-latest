import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useId, useMemo, useState, type ReactNode } from "react";

import { OfferFilters } from "@/features/marketplace/components/offer-filters";
import { regionLabel } from "@/features/marketplace/lib/commodity-labels";
import type { CoffeeRegion, OfferSearch } from "@/features/marketplace/types/commodity";
import { cn } from "@/shared/lib/utils";
import { DebouncedNumberInput } from "@/features/marketplace/components/browse/debounced-number-input";
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";

/** Listing types, chosen with the tabs above the results. */
export const OFFER_INTENTS = [
  { id: "all", label: "intent.allOpportunities" },
  { id: "sell", label: "intent.sellOffers" },
  { id: "buy", label: "intent.buyRequests" },
] as const satisfies readonly { id: string; label: MessageKey }[];

const control =
  "h-11 w-full rounded-xl border border-t-border bg-t-surface px-3 text-sm text-t-ink outline-none transition focus:border-t-primary focus:ring-4 focus:ring-t-primary/10";

/**
 * The filter column: location, quantity, verified traders, then finer coffee
 * details. Commodity is picked with the pills above the results.
 */
export function OffersSidebar({
  regionCounts,
  filters,
  onChange,
  onReset,
  resultCount,
}: {
  /** Listings per location under the other filters, counted by the server. */
  regionCounts: Map<CoffeeRegion, number>;
  filters: OfferSearch;
  onChange: (filters: OfferSearch) => void;
  onReset: () => void;
  resultCount: number;
}) {
  const { language, t, tp } = useLanguage();
  const id = useId();
  const [advanced, setAdvanced] = useState(false);
  // Locations that have listings under the other filters, plus the chosen one.
  const locations = useMemo(() => {
    const counts = new Map(regionCounts);
    if (filters.region && filters.region !== "all" && !counts.has(filters.region))
      counts.set(filters.region, 0);
    return [...counts]
      .map(([region, count]) => ({ region, count, label: regionLabel(region) }))
      .sort((a, b) => a.label.localeCompare(b.label, language));
  }, [regionCounts, filters.region, language]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <SlidersHorizontal className="h-5 w-5 text-t-primary" aria-hidden />
            {t("common.filters")}
          </h2>
          <p className="mt-0.5 text-xs text-t-muted" aria-live="polite">
            {/* Keyed on the count so it pops each time the number changes; the number's
                place in the sentence depends on the language. */}
            <span
              key={resultCount}
              className="inline-block tabular-nums animate-in fade-in zoom-in-75 duration-300 motion-reduce:animate-none"
            >
              {tp("filter.matches", resultCount)
                .split(formatNumber(resultCount))
                .flatMap((part, index) =>
                  index === 0
                    ? [part]
                    : [
                        <span key={index} className="font-semibold text-t-primary">
                          {formatNumber(resultCount)}
                        </span>,
                        part,
                      ],
                )}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="text-xs text-t-muted underline underline-offset-2 hover:text-t-primary"
        >
          {t("common.clearAll")}
        </button>
      </div>

      <Field label={t("filter.location")} htmlFor={`${id}-location`}>
        <Select
          id={`${id}-location`}
          value={filters.region ?? "all"}
          onChange={(value) => onChange({ ...filters, region: value as CoffeeRegion | "all" })}
        >
          <option value="all">{t("filter.allLocations")}</option>
          {locations.map(({ region, label, count }) => (
            <option key={region} value={region}>
              {label} ({count})
            </option>
          ))}
        </Select>
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-t-ink">{t("filter.quantityKg")}</legend>
        <div className="flex items-center gap-2">
          <DebouncedNumberInput
            inputMode="numeric"
            min={0}
            aria-label={t("filter.minQty")}
            placeholder={t("filter.min")}
            value={filters.qtyMin ?? ""}
            onCommit={(value) => onChange({ ...filters, qtyMin: value })}
            className={cn(control, "min-w-0")}
          />
          <span className="text-t-muted" aria-hidden>
            –
          </span>
          <DebouncedNumberInput
            inputMode="numeric"
            min={0}
            aria-label={t("filter.maxQty")}
            placeholder={t("filter.max")}
            value={filters.qtyMax ?? ""}
            onCommit={(value) => onChange({ ...filters, qtyMax: value })}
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
        {t("filter.verifiedOnly")}
      </label>

      <div className="border-t border-t-border pt-4">
        <button
          type="button"
          onClick={() => setAdvanced((value) => !value)}
          aria-expanded={advanced}
          className="flex min-h-10 w-full items-center justify-between text-sm font-semibold text-t-ink"
        >
          {t("filter.more")}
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
