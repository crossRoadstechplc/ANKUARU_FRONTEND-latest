import type { NewsItem } from "@/features/marketplace/data/news";
import {
  activePanelFilterCount,
  type ContentFilters,
  type ContentKind,
  defaultContentFilters,
  panelFilterKeys,
} from "@/features/marketplace/lib/content-filters";

const fieldClass =
  "w-full min-w-0 rounded-xl border border-t-border bg-t-bg px-3 py-2.5 text-sm text-t-ink outline-none focus:border-t-primary";

/** Secondary filters for the tenders/events listing; search, status and sort are in the toolbar. */
export function ContentFiltersPanel({
  kind,
  items,
  value,
  onChange,
}: {
  kind: ContentKind;
  items: NewsItem[];
  value: ContentFilters;
  onChange: (value: ContentFilters) => void;
}) {
  const categories = [...new Set(items.map((item) => item.category))].sort();
  const sources = [...new Set(items.map((item) => item.source).filter(Boolean))].sort();
  const changed = activePanelFilterCount(value) > 0;
  const sourceLabel = kind === "tenders" ? "Issuer" : "Organizer";
  const clear = () =>
    onChange({
      ...value,
      ...Object.fromEntries(panelFilterKeys.map((key) => [key, defaultContentFilters[key]])),
    });

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-t-ink">More filters</h2>
        <button
          type="button"
          onClick={clear}
          disabled={!changed}
          className="text-sm font-semibold text-t-primary hover:underline disabled:cursor-default disabled:text-t-muted disabled:no-underline disabled:opacity-50"
        >
          Clear
        </button>
      </div>
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-t-ink">
          Sector
          <select
            value={value.category}
            onChange={(event) => onChange({ ...value, category: event.target.value })}
            className={fieldClass}
          >
            <option value="">All sectors</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-t-ink">
          {sourceLabel}
          <select
            value={value.source}
            onChange={(event) => onChange({ ...value, source: event.target.value })}
            className={fieldClass}
          >
            <option value="">All {sourceLabel.toLowerCase()}s</option>
            {sources.map((source) => (
              <option key={source} value={source}>
                {source}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="min-w-0">
          <legend className="mb-2 text-sm font-medium text-t-ink">Posted between</legend>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex min-w-0 flex-col gap-1 text-xs text-t-muted">
              From
              <input
                type="date"
                value={value.publishedFrom}
                max={value.publishedTo || undefined}
                onChange={(event) => onChange({ ...value, publishedFrom: event.target.value })}
                className={fieldClass}
              />
            </label>
            <label className="flex min-w-0 flex-col gap-1 text-xs text-t-muted">
              To
              <input
                type="date"
                value={value.publishedTo}
                min={value.publishedFrom || undefined}
                onChange={(event) => onChange({ ...value, publishedTo: event.target.value })}
                className={fieldClass}
              />
            </label>
          </div>
          {value.publishedFrom && value.publishedTo && value.publishedFrom > value.publishedTo && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              The end date must be on or after the start date.
            </p>
          )}
        </fieldset>
        <label className="flex items-center gap-2 text-sm font-medium text-t-ink">
          <input
            type="checkbox"
            checked={value.featuredOnly}
            onChange={(event) => onChange({ ...value, featuredOnly: event.target.checked })}
            className="h-4 w-4 accent-t-primary"
          />
          Featured only
        </label>
      </div>
    </>
  );
}
