import { X } from "lucide-react";

import { origins } from "@/features/marketplace/data/origins";
import { activeFilterChips, DEFAULT_FILTERS } from "@/features/marketplace/lib/marketplace-filters";
import type {
  MarketplaceFilters,
  ProcessingMethod,
  SortOption,
} from "@/features/marketplace/types/marketplace";

const PROCESSES: (ProcessingMethod | "All")[] = ["All", "Washed", "Natural", "Honey"];
const GRADES = ["All", "Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5"];

type CoffeeFiltersProps = {
  filters: MarketplaceFilters;
  onChange: (next: MarketplaceFilters) => void;
  grades?: string[];
};

export function CoffeeFilters({ filters, onChange, grades = GRADES }: CoffeeFiltersProps) {
  const chips = activeFilterChips(filters);
  const field =
    "rounded-lg border border-t-border bg-t-bg px-2.5 py-2 text-sm font-semibold outline-none focus:ring-2 focus:ring-t-primary";

  const clearChip = (key: keyof MarketplaceFilters) => {
    onChange({ ...filters, [key]: DEFAULT_FILTERS[key] });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 rounded-2xl bg-t-surface p-3 ring-1 ring-t-border sm:flex-row sm:flex-wrap sm:items-end">
        <label className="min-w-[10rem] flex-1 text-[11px] font-bold uppercase tracking-wide text-t-ink/50">
          Search
          <input
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Origin, grade, supplier…"
            className={`${field} mt-1.5 w-full normal-case tracking-normal text-t-ink`}
          />
        </label>

        <label className="text-[11px] font-bold uppercase tracking-wide text-t-ink/50">
          Origin
          <select
            value={filters.origin}
            onChange={(e) =>
              onChange({
                ...filters,
                origin: e.target.value as MarketplaceFilters["origin"],
              })
            }
            className={`${field} mt-1.5 block w-full min-w-[9rem] normal-case tracking-normal text-t-ink`}
          >
            <option value="All">All</option>
            {origins.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>

        <label className="text-[11px] font-bold uppercase tracking-wide text-t-ink/50">
          Processing
          <select
            value={filters.processingMethod}
            onChange={(e) =>
              onChange({
                ...filters,
                processingMethod: e.target.value as MarketplaceFilters["processingMethod"],
              })
            }
            className={`${field} mt-1.5 block w-full min-w-[8rem] normal-case tracking-normal text-t-ink`}
          >
            {PROCESSES.map((p) => (
              <option key={p} value={p}>
                {p === "All" ? "All" : p}
              </option>
            ))}
          </select>
        </label>

        <label className="text-[11px] font-bold uppercase tracking-wide text-t-ink/50">
          Grade
          <select
            value={filters.grade}
            onChange={(e) => onChange({ ...filters, grade: e.target.value })}
            className={`${field} mt-1.5 block w-full min-w-[8rem] normal-case tracking-normal text-t-ink`}
          >
            {grades.map((g) => (
              <option key={g} value={g}>
                {g === "All" ? "All" : g}
              </option>
            ))}
          </select>
        </label>

        <label className="text-[11px] font-bold uppercase tracking-wide text-t-ink/50">
          Sort
          <select
            value={filters.sort}
            onChange={(e) => onChange({ ...filters, sort: e.target.value as SortOption })}
            className={`${field} mt-1.5 block w-full min-w-[10rem] normal-case tracking-normal text-t-ink`}
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price low to high</option>
            <option value="price-desc">Price high to low</option>
            <option value="quantity">Quantity high to low</option>
          </select>
        </label>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
          {chips.map((chip) => (
            <button
              key={chip.key + chip.label}
              type="button"
              onClick={() => clearChip(chip.key)}
              className="ank-btn inline-flex items-center gap-1.5 rounded-full bg-t-bg px-3 py-1.5 text-xs font-bold text-t-primary ring-1 ring-t-border"
            >
              {chip.label}
              <X className="h-3.5 w-3.5" aria-hidden />
              <span className="sr-only">Remove {chip.label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => onChange(DEFAULT_FILTERS)}
            className="text-xs font-bold text-t-cta hover:underline"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}
