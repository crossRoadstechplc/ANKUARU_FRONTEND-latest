import { Search, X } from "lucide-react";

import type { NewsItem } from "@/features/marketplace/data/news";
import {
  type ContentFilters,
  defaultContentFilters,
} from "@/features/marketplace/lib/content-filters";

const fieldClass =
  "w-full min-w-0 rounded-xl border border-t-border bg-t-bg px-3 py-2.5 text-sm text-t-ink outline-none focus:border-t-primary";

export function ContentFiltersPanel({
  kind,
  items,
  value,
  onChange,
}: {
  kind: "events" | "tenders";
  items: NewsItem[];
  value: ContentFilters;
  onChange: (value: ContentFilters) => void;
}) {
  const categories = [...new Set(items.map((item) => item.category))].sort();
  const sources = [...new Set(items.map((item) => item.source).filter(Boolean))].sort();
  const changed = Object.keys(defaultContentFilters).some(
    (key) =>
      value[key as keyof ContentFilters] !== defaultContentFilters[key as keyof ContentFilters],
  );

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-t-ink">Filters</h2>
        <button
          type="button"
          onClick={() => onChange({ ...defaultContentFilters })}
          disabled={!changed}
          className="text-sm font-semibold text-t-primary hover:underline disabled:cursor-default disabled:text-t-muted disabled:no-underline disabled:opacity-50"
        >
          Clear filters
        </button>
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex min-w-0 items-center gap-2 rounded-full border border-t-border bg-t-bg px-4 py-2.5 focus-within:border-t-primary">
          <Search className="h-4 w-4 shrink-0 text-t-muted" aria-hidden />
          <input
            type="search"
            aria-label={`Search ${kind}`}
            placeholder={`Search ${kind}…`}
            value={value.search}
            onChange={(event) => onChange({ ...value, search: event.target.value })}
            className="min-w-0 flex-1 bg-transparent text-sm text-t-ink outline-none placeholder:text-t-muted"
          />
          {value.search && (
            <button
              type="button"
              onClick={() => onChange({ ...value, search: "" })}
              aria-label="Clear search"
            >
              <X className="h-4 w-4 text-t-muted" aria-hidden />
            </button>
          )}
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-t-ink">
          Category
          <select
            value={value.category}
            onChange={(event) => onChange({ ...value, category: event.target.value })}
            aria-label="Filter by category"
            className={fieldClass}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-t-ink">
          Source
          <select
            value={value.source}
            onChange={(event) => onChange({ ...value, source: event.target.value })}
            className={fieldClass}
          >
            <option value="">All sources</option>
            {sources.map((source) => (
              <option key={source} value={source}>
                {source}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="flex min-w-0 flex-col gap-3">
          <legend className="mb-2 text-sm font-semibold text-t-ink">Publication date</legend>
          <label className="flex flex-col gap-1.5 text-sm text-t-muted">
            Published from
            <input
              type="date"
              value={value.publishedFrom}
              max={value.publishedTo || undefined}
              onChange={(event) => onChange({ ...value, publishedFrom: event.target.value })}
              className={fieldClass}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm text-t-muted">
            Published through
            <input
              type="date"
              value={value.publishedTo}
              min={value.publishedFrom || undefined}
              onChange={(event) => onChange({ ...value, publishedTo: event.target.value })}
              className={fieldClass}
            />
          </label>
          {value.publishedFrom && value.publishedTo && value.publishedFrom > value.publishedTo && (
            <p role="alert" className="text-sm text-red-600">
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
        <label className="flex flex-col gap-1.5 text-sm font-medium text-t-ink">
          Sort by
          <select
            value={value.sort}
            onChange={(event) =>
              onChange({ ...value, sort: event.target.value as ContentFilters["sort"] })
            }
            className={fieldClass}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </label>
      </div>
    </>
  );
}
