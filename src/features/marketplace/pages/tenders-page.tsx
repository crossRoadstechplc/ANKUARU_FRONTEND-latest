import { Link } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ChevronRight, Clock3 } from "lucide-react";
import { useState } from "react";

import { ContentFiltersPanel } from "@/features/marketplace/components/content-filters";
import { defaultContentFilters, filterContent } from "@/features/marketplace/lib/content-filters";

import { CONTENT_PAGE_SIZE, fetchPublicTendersPage } from "@/features/admin/api/content.api";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { formatNewsDate, type NewsItem } from "@/features/marketplace/data/news";
import { queryKeys } from "@/shared/api/query-keys";
import { ContentFeedSkeleton } from "@/features/marketplace/components/skeletons/content-feed-skeleton";

export function TendersPage() {
  const [filters, setFilters] = useState({ ...defaultContentFilters });
  const tenders = useInfiniteQuery({
    queryKey: queryKeys.content.tenderPages,
    queryFn: ({ pageParam }) => fetchPublicTendersPage(CONTENT_PAGE_SIZE, pageParam ?? undefined),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
  const items = tenders.data?.pages.flatMap((page) => page.items) ?? [];
  const filtered = filterContent(items, filters);

  return (
    <MarketplaceShell>
      <main id="main-content" className="pb-20">
        <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-5">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-t-muted">
            <Link to="/" className="hover:text-t-primary">
              Home
            </Link>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <span aria-current="page" className="text-t-ink">
              Tenders
            </span>
          </nav>
          <header className="mt-5">
            <h1 className="font-display text-3xl font-bold text-t-ink">Tenders</h1>
            <p className="mt-2 text-sm text-t-muted">
              Browse current procurement and supply opportunities.
            </p>
          </header>
        </div>
        <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-6 sm:px-5 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
          <aside
            aria-label="Filters"
            className="rounded-3xl border border-t-border bg-t-surface p-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1"
          >
            <Link
              to="/dashboard/tenders"
              className="mb-5 flex justify-center rounded-full bg-t-primary px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110"
            >
              Submit a tender
            </Link>
            <ContentFiltersPanel
              kind="tenders"
              items={items}
              value={filters}
              onChange={setFilters}
            />
          </aside>
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <p className="mb-6 text-sm text-t-muted" role="status" aria-live="polite">
              {tenders.isPending
                ? "Loading tenders…"
                : `${filtered.length} ${filtered.length === 1 ? "tender" : "tenders"} shown`}
            </p>
            {tenders.error ? (
              <p role="alert" className="text-sm text-red-600">
                Tenders could not be loaded: {tenders.error.message}
              </p>
            ) : tenders.isPending ? (
              <ContentFeedSkeleton label="Loading tenders…" listView />
            ) : filtered.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-t-border bg-t-surface px-6 py-16 text-center">
                <p className="text-lg font-semibold text-t-ink">
                  {items.length ? "No tenders match" : "No published tenders yet"}
                </p>
                <p className="mt-1 text-sm text-t-muted">
                  {items.length
                    ? "Try changing or clearing your filters."
                    : "New tenders will appear here."}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                {filtered.map((item) => (
                  <TenderCard key={item.id} item={item} />
                ))}
              </div>
            )}
            {tenders.isFetchingNextPage && (
              <ContentFeedSkeleton label="Loading more tenders…" className="mt-5" listView />
            )}
            {tenders.hasNextPage && (
              <div className="mt-8 text-center">
                <p className="mb-3 text-sm text-t-muted">
                  Filters apply to loaded tenders. Load more to include more results.
                </p>
                <button
                  type="button"
                  onClick={() => void tenders.fetchNextPage()}
                  disabled={tenders.isFetchingNextPage}
                  className="rounded-full border border-t-border bg-t-surface px-6 py-3 text-sm font-semibold text-t-ink transition-colors hover:border-t-primary hover:text-t-primary disabled:cursor-wait disabled:opacity-60"
                >
                  {tenders.isFetchingNextPage ? "Loading tenders…" : "Load more tenders"}
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </MarketplaceShell>
  );
}

function TenderCard({ item }: { item: NewsItem }) {
  return (
    <Link
      to="/tenders/$tenderId"
      params={{ tenderId: item.id }}
      className="group rounded-2xl border border-t-border bg-t-surface p-3 transition-shadow duration-300 hover:border-t-primary/40 hover:bg-t-soft/20 hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary sm:p-4"
    >
      <div className="flex items-start gap-4">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-t-soft to-t-bg sm:h-28 sm:w-28">
          {item.imageUrl && (
            <img
              src={item.imageUrl}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs text-t-muted sm:text-sm">
              <Clock3 className="h-4 w-4 shrink-0 text-t-primary" aria-hidden />
              {formatNewsDate(item.publishedAt)}
            </span>
          </div>
          <h2 className="mt-2 line-clamp-3 font-display text-base font-bold leading-snug text-t-ink sm:text-xl">
            {item.title}
          </h2>
        </div>
      </div>
      <p className="mt-4 text-sm leading-5 text-t-muted sm:text-base sm:leading-6">
        {item.summary}
      </p>
      <p className="mt-3 truncate text-xs font-medium text-t-muted sm:text-sm">
        Issued by {item.source}
      </p>
    </Link>
  );
}
