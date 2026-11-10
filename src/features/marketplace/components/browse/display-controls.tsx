import { Eye, EyeOff, LayoutGrid, List } from "lucide-react";

import type { OfferSort } from "@/features/marketplace/types/commodity";
import { SORT_OPTIONS } from "@/features/marketplace/lib/sort-options";
import { cn } from "@/shared/lib/utils";

/** Grid or list layout, price visibility and sort order for the results. */
export function DisplayControls({
  listView,
  onListViewChange,
  showPrices,
  onTogglePrices,
  sort,
  onSortChange,
}: {
  listView: boolean;
  onListViewChange: (listView: boolean) => void;
  showPrices: boolean;
  onTogglePrices: () => void;
  sort: OfferSort;
  onSortChange: (sort: OfferSort) => void;
}) {
  const layoutButton = (list: boolean) =>
    cn(
      "grid h-8 w-8 place-items-center rounded-lg",
      listView === list ? "bg-t-primary/8 text-t-primary" : "text-t-muted hover:bg-t-bg",
    );

  return (
    <>
      <div
        role="group"
        aria-label="Listing layout"
        className="hidden items-center gap-0.5 border-r border-t-border pr-1.5 sm:flex"
      >
        <button
          type="button"
          aria-label="Grid view"
          aria-pressed={!listView}
          onClick={() => onListViewChange(false)}
          className={layoutButton(false)}
        >
          <LayoutGrid className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          aria-label="List view"
          aria-pressed={listView}
          onClick={() => onListViewChange(true)}
          className={layoutButton(true)}
        >
          <List className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <button
        type="button"
        onClick={onTogglePrices}
        aria-label={showPrices ? "Hide prices" : "Show prices"}
        title={showPrices ? "Hide prices" : "Show prices"}
        aria-pressed={showPrices}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium hover:bg-t-bg",
          showPrices ? "text-t-ink" : "text-t-muted",
        )}
      >
        {showPrices ? (
          <Eye className="h-4 w-4" aria-hidden />
        ) : (
          <EyeOff className="h-4 w-4" aria-hidden />
        )}
        <span className="hidden sm:inline" aria-hidden>
          {showPrices ? "Prices on" : "Prices hidden"}
        </span>
      </button>
      <label className="flex min-w-0 items-center gap-2 text-[11px] text-t-muted">
        <span className="sr-only 2xl:not-sr-only">Sort by</span>
        <select
          value={sort}
          onChange={(event) => onSortChange(event.target.value as OfferSort)}
          className="h-8 min-w-0 max-w-40 rounded-lg border border-t-border bg-t-surface px-2 text-xs text-t-ink outline-none focus-visible:ring-2 focus-visible:ring-t-primary"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
