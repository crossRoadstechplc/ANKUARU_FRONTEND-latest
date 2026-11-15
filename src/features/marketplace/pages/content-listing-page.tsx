import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  CalendarDays,
  ChevronRight,
  FileText,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useState } from "react";

import {
  CONTENT_PAGE_SIZE,
  fetchPublicEventsPage,
  fetchPublicTendersPage,
} from "@/features/admin/api/content.api";
import { ContentFiltersPanel } from "@/features/marketplace/components/content-filters";
import { PublishedContentCard } from "@/features/marketplace/components/published-content-card";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { ContentFeedSkeleton } from "@/features/marketplace/components/skeletons/content-feed-skeleton";
import {
  activePanelFilterCount,
  type ContentFilters,
  type ContentKind,
  type ContentStatusFilter,
  defaultContentFilters,
  filterContent,
  statusCounts,
} from "@/features/marketplace/lib/content-filters";
import { queryKeys } from "@/shared/api/query-keys";
import { cn } from "@/shared/lib/utils";

const COPY = {
  tenders: {
    breadcrumb: "Tenders",
    title: "Tenders",
    icon: FileText,
    submitTo: "/dashboard/tenders",
    submitLabel: "Submit a tender",
    singular: "tender",
    plural: "tenders",
    tabs: { all: "All", active: "Open", soon: "Closing this week", closed: "Closed" },
    relevant: "Deadline soonest",
    empty: "New tenders will appear here as soon as they are published.",
    fetchPage: fetchPublicTendersPage,
    queryKey: queryKeys.content.tenderPages,
  },
  events: {
    breadcrumb: "Events",
    title: "Events",
    icon: CalendarDays,
    submitTo: "/dashboard/events",
    submitLabel: "Submit an event",
    singular: "event",
    plural: "events",
    tabs: { all: "All", active: "Upcoming", soon: "This week", closed: "Past" },
    relevant: "Starting soonest",
    empty: "New events will appear here as soon as they are published.",
    fetchPage: fetchPublicEventsPage,
    queryKey: queryKeys.content.eventPages,
  },
} as const;

const STATUS_ORDER: ContentStatusFilter[] = ["all", "active", "soon", "closed"];

export function ContentListingPage({ kind }: { kind: ContentKind }) {
  const copy = COPY[kind];
  const Icon = copy.icon;
  const [filters, setFilters] = useState<ContentFilters>({ ...defaultContentFilters });
  const [panelOpen, setPanelOpen] = useState(false);
  const query = useInfiniteQuery({
    queryKey: copy.queryKey,
    refetchInterval: 5 * 60_000,
    queryFn: ({ pageParam }) => copy.fetchPage(CONTENT_PAGE_SIZE, pageParam ?? undefined),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const filtered = filterContent(items, filters, kind);
  const counts = statusCounts(items, kind);
  const panelCount = activePanelFilterCount(filters);
  const anyFilter = panelCount > 0 || filters.search.trim() !== "" || filters.status !== "all";
  const update = (patch: Partial<ContentFilters>) =>
    setFilters((current) => ({ ...current, ...patch }));
  const noun = filtered.length === 1 ? copy.singular : copy.plural;

  return (
    <MarketplaceShell>
      <main id="main-content" className="bg-t-soft/25 pb-20">
        {/* Header band */}
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-6 sm:px-6">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-t-muted">
            <Link to="/" className="hover:text-t-primary">
              Home
            </Link>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <span aria-current="page" className="text-t-ink">
              {copy.breadcrumb}
            </span>
          </nav>
          <h1 className="sr-only">{copy.title}</h1>
          <Link
            to={copy.submitTo}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-t-primary px-4 text-sm font-semibold text-white transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
          >
            <Plus className="size-4" aria-hidden />
            {copy.submitLabel}
          </Link>
        </div>

        <div className="mx-auto grid max-w-7xl gap-6 px-4 pt-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
          <div className="min-w-0">
            {/* Toolbar: search, sort, status tabs */}
            <div className="rounded-2xl border border-t-border bg-t-surface p-3 shadow-sm sm:p-4">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-t-border bg-t-bg px-3.5 focus-within:border-t-primary">
                  <Search className="h-4 w-4 shrink-0 text-t-muted" aria-hidden />
                  <input
                    type="search"
                    aria-label={`Search ${copy.plural}`}
                    placeholder={`Search ${copy.plural} by title, ${kind === "tenders" ? "issuer" : "organizer"} or location…`}
                    value={filters.search}
                    onChange={(event) => update({ search: event.target.value })}
                    className="min-h-11 min-w-0 flex-1 bg-transparent text-sm text-t-ink outline-none placeholder:text-t-muted"
                  />
                  {filters.search && (
                    <button
                      type="button"
                      onClick={() => update({ search: "" })}
                      aria-label="Clear search"
                      className="rounded-full p-1 text-t-muted hover:bg-t-soft hover:text-t-ink"
                    >
                      <X className="h-4 w-4" aria-hidden />
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-t-border bg-t-bg px-3 text-sm text-t-muted sm:flex-none">
                    <span className="shrink-0">Sort</span>
                    <select
                      value={filters.sort}
                      onChange={(event) =>
                        update({ sort: event.target.value as ContentFilters["sort"] })
                      }
                      className="min-h-11 min-w-0 flex-1 bg-transparent font-medium text-t-ink outline-none"
                    >
                      <option value="relevant">{copy.relevant}</option>
                      <option value="newest">Newest posted</option>
                      <option value="oldest">Oldest posted</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => setPanelOpen((open) => !open)}
                    aria-expanded={panelOpen}
                    aria-controls="content-filters-panel"
                    className={cn(
                      "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors lg:hidden",
                      panelOpen || panelCount
                        ? "border-t-primary bg-t-primary/10 text-t-primary"
                        : "border-t-border bg-t-bg text-t-ink",
                    )}
                  >
                    <SlidersHorizontal className="size-4" aria-hidden />
                    Filters
                    {panelCount > 0 && (
                      <span className="rounded-full bg-t-primary px-1.5 text-xs text-white">
                        {panelCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <div
                role="group"
                aria-label={`Filter ${copy.plural} by status`}
                className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-0.5"
              >
                {STATUS_ORDER.map((status) => {
                  const selected = filters.status === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => update({ status })}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                        selected
                          ? "bg-t-ink text-t-surface"
                          : "bg-t-bg text-t-muted hover:bg-t-soft hover:text-t-ink",
                      )}
                    >
                      {copy.tabs[status]}
                      {!query.isPending && (
                        <span
                          className={cn(
                            "rounded-full px-1.5 text-xs tabular-nums",
                            selected ? "bg-t-surface/20" : "bg-t-surface",
                          )}
                        >
                          {counts[status]}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mobile filter panel */}
            {panelOpen && (
              <div
                id="content-filters-panel"
                className="mt-3 rounded-2xl border border-t-border bg-t-surface p-5 shadow-sm lg:hidden"
              >
                <ContentFiltersPanel
                  kind={kind}
                  items={items}
                  value={filters}
                  onChange={setFilters}
                />
              </div>
            )}

            <div className="mb-3 mt-5 flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-sm text-t-muted" role="status" aria-live="polite">
                {query.isPending ? (
                  `Loading ${copy.plural}…`
                ) : (
                  <>
                    <span className="font-semibold text-t-ink">{filtered.length}</span>{" "}
                    {filters.status === "all"
                      ? noun
                      : `${copy.tabs[filters.status].toLowerCase()} ${noun}`}
                    {query.hasNextPage && " (load more for older posts)"}
                  </>
                )}
              </p>
              {anyFilter && (
                <button
                  type="button"
                  onClick={() => setFilters({ ...defaultContentFilters, sort: filters.sort })}
                  className="text-sm font-semibold text-t-primary hover:underline"
                >
                  Reset filters
                </button>
              )}
            </div>

            {query.error ? (
              <p
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {copy.title} could not be loaded: {query.error.message}
              </p>
            ) : query.isPending ? (
              <ContentFeedSkeleton label={`Loading ${copy.plural}…`} listView />
            ) : filtered.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-t-border bg-t-surface px-6 py-16 text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-t-soft/70 text-t-primary">
                  <Icon className="size-6" aria-hidden />
                </span>
                <p className="mt-4 text-lg font-semibold text-t-ink">
                  {items.length ? `No ${copy.plural} match` : `No published ${copy.plural} yet`}
                </p>
                <p className="mt-1 text-sm text-t-muted">
                  {items.length ? "Try another status tab or reset your filters." : copy.empty}
                </p>
                {items.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setFilters({ ...defaultContentFilters })}
                    className="mt-5 rounded-full border border-t-border px-5 py-2 text-sm font-semibold text-t-ink hover:border-t-primary hover:text-t-primary"
                  >
                    Reset filters
                  </button>
                ) : (
                  <Link
                    to={copy.submitTo}
                    className="mt-5 inline-flex rounded-full border border-t-border px-5 py-2 text-sm font-semibold text-t-ink hover:border-t-primary hover:text-t-primary"
                  >
                    {copy.submitLabel}
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {filtered.map((item) => (
                  <PublishedContentCard
                    key={item.id}
                    item={item}
                    kind={kind === "tenders" ? "tender" : "event"}
                  />
                ))}
              </div>
            )}

            {query.isFetchingNextPage && (
              <ContentFeedSkeleton
                label={`Loading more ${copy.plural}…`}
                className="mt-4"
                listView
              />
            )}
            {query.hasNextPage && (
              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => void query.fetchNextPage()}
                  disabled={query.isFetchingNextPage}
                  className="rounded-full border border-t-border bg-t-surface px-6 py-3 text-sm font-semibold text-t-ink transition-colors hover:border-t-primary hover:text-t-primary disabled:cursor-wait disabled:opacity-60"
                >
                  {query.isFetchingNextPage
                    ? `Loading ${copy.plural}…`
                    : `Load more ${copy.plural}`}
                </button>
                <p className="mt-2 text-xs text-t-muted">
                  Search and filters apply to the {copy.plural} loaded so far.
                </p>
              </div>
            )}
          </div>

          {/* Desktop filter panel */}
          <aside
            aria-label="More filters"
            className="hidden rounded-2xl border border-t-border bg-t-surface p-5 shadow-sm lg:sticky lg:top-24 lg:block"
          >
            <ContentFiltersPanel kind={kind} items={items} value={filters} onChange={setFilters} />
          </aside>
        </div>
      </main>
    </MarketplaceShell>
  );
}
