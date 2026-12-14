import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarDays, ChevronRight, FileText, Search, SlidersHorizontal, X } from "lucide-react";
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
import { useLanguage } from "@/shared/i18n/use-language";

const COPY = {
  tenders: {
    title: "nav.tenders",
    icon: FileText,
    fetchPage: fetchPublicTendersPage,
    queryKey: queryKeys.content.tenderPages,
  },
  events: {
    title: "nav.events",
    icon: CalendarDays,
    fetchPage: fetchPublicEventsPage,
    queryKey: queryKeys.content.eventPages,
  },
} as const;

const STATUS_ORDER: ContentStatusFilter[] = ["all", "active", "soon", "closed"];

export function ContentListingPage({ kind }: { kind: ContentKind }) {
  const { t, tp } = useLanguage();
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

  return (
    <MarketplaceShell breadcrumbs={false}>
      <main id="main-content" className="pb-20">
        {/* Header band */}
        <div className="page-container flex flex-wrap items-center justify-between gap-3 pt-6">
          <nav aria-label={t("crumb.label")} className="flex items-center gap-1 text-sm text-t-muted">
            <Link to="/" className="hover:text-t-primary">
              {t("nav.home")}
            </Link>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <span aria-current="page" className="text-t-ink">
              {t(copy.title)}
            </span>
          </nav>
          <h1 className="sr-only">{t(copy.title)}</h1>
        </div>

        <div className="page-container grid gap-6 pt-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
          <div className="min-w-0">
            {/* Toolbar: search, sort, status tabs */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-t-border bg-t-surface px-3.5 focus-within:border-t-primary">
                <Search className="h-4 w-4 shrink-0 text-t-muted" aria-hidden />
                <input
                  type="search"
                  aria-label={t(`cl.${kind}.search`)}
                  placeholder={t("common.searchPlaceholder")}
                  value={filters.search}
                  onChange={(event) => update({ search: event.target.value })}
                  className="min-h-11 min-w-0 flex-1 bg-transparent text-sm text-t-ink outline-none placeholder:text-t-muted"
                />
                {filters.search && (
                  <button
                    type="button"
                    onClick={() => update({ search: "" })}
                    aria-label={t("res.clearSearch")}
                    className="rounded-full p-1 text-t-muted hover:bg-t-soft hover:text-t-ink"
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                )}
              </div>
              <label className="flex items-center gap-1.5 rounded-xl border border-t-border bg-t-surface px-3.5 text-sm text-t-muted">
                <span className="shrink-0">{t("res.sort")}</span>
                <select
                  value={filters.sort}
                  onChange={(event) =>
                    update({ sort: event.target.value as ContentFilters["sort"] })
                  }
                  className="min-h-11 bg-transparent font-medium text-t-ink outline-none"
                >
                  <option value="relevant">{t(`cl.${kind}.relevant`)}</option>
                  <option value="newest">{t("res.newest")}</option>
                  <option value="oldest">{t("res.oldest")}</option>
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
                    : "border-t-border bg-t-surface text-t-ink",
                )}
              >
                <SlidersHorizontal className="size-4" aria-hidden />
                {t("common.filters")}
                {panelCount > 0 && (
                  <span className="rounded-full bg-t-primary px-1.5 text-xs text-white">
                    {panelCount}
                  </span>
                )}
              </button>
            </div>

            <div
              role="group"
              aria-label={t(`cl.${kind}.filterStatus`)}
              className="mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5"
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
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                      selected
                        ? "bg-t-ink text-t-surface"
                        : "border border-t-border bg-t-surface text-t-muted hover:bg-t-soft hover:text-t-ink",
                    )}
                  >
                    {t(`cl.${kind}.tab.${status}`)}
                    {!query.isPending && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 text-[11px] tabular-nums",
                          selected ? "bg-t-surface/20" : "bg-t-soft",
                        )}
                      >
                        {counts[status]}
                      </span>
                    )}
                  </button>
                );
              })}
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

            <div className="mb-3 mt-4 flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-sm text-t-muted" role="status" aria-live="polite">
                {query.isPending ? null : (
                  tp(`cl.${kind}.count`, filtered.length)
                )}
              </p>
              {anyFilter && (
                <button
                  type="button"
                  onClick={() => setFilters({ ...defaultContentFilters, sort: filters.sort })}
                  className="text-sm font-semibold text-t-primary hover:underline"
                >
                  {t("res.resetFilters")}
                </button>
              )}
            </div>

            {query.error ? (
              <p
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {t(`cl.${kind}.failed`, { error: query.error.message })}
              </p>
            ) : query.isPending ? (
              <ContentFeedSkeleton
                label={t(kind === "tenders" ? "content.loadingTenders" : "content.loadingEvents")}
                listView
              />
            ) : filtered.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-t-border bg-t-surface px-6 py-16 text-center">
                <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-t-soft/70 text-t-primary">
                  <Icon className="size-6" aria-hidden />
                </span>
                <p className="mt-4 text-lg font-semibold text-t-ink">
                  {t(items.length ? `cl.${kind}.noneMatch` : `cl.${kind}.noneYet`)}
                </p>
                <p className="mt-1 text-sm text-t-muted">
                  {t(items.length ? "cl.noneMatchHint" : `cl.${kind}.empty`)}
                </p>
                {items.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setFilters({ ...defaultContentFilters })}
                    className="mt-5 rounded-full border border-t-border px-5 py-2 text-sm font-semibold text-t-ink hover:border-t-primary hover:text-t-primary"
                  >
                    {t("res.resetFilters")}
                  </button>
                ) : null}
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
                label={t(`cl.${kind}.loadingMore`)}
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
                  {query.isFetchingNextPage ? t("common.loading") : t("common.loadMore")}
                </button>
              </div>
            )}
          </div>

          {/* Desktop filter panel */}
          <aside
            aria-label={t("res.moreFilters")}
            className="hidden rounded-2xl border border-t-border bg-t-surface p-5 shadow-sm lg:sticky lg:top-24 lg:block"
          >
            <ContentFiltersPanel kind={kind} items={items} value={filters} onChange={setFilters} />
          </aside>
        </div>
      </main>
    </MarketplaceShell>
  );
}
