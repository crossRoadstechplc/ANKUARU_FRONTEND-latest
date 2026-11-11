import { Link } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { CalendarDays, ChevronRight } from "lucide-react";
import { useState } from "react";

import { ContentFiltersPanel } from "@/features/marketplace/components/content-filters";
import { defaultContentFilters, filterContent } from "@/features/marketplace/lib/content-filters";

import { CONTENT_PAGE_SIZE, fetchPublicEventsPage } from "@/features/admin/api/content.api";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { formatNewsDate, type NewsItem } from "@/features/marketplace/data/news";
import { queryKeys } from "@/shared/api/query-keys";
import { ContentFeedSkeleton } from "@/features/marketplace/components/skeletons/content-feed-skeleton";

export function EventsPage() {
  const [filters, setFilters] = useState({ ...defaultContentFilters });
  const events = useInfiniteQuery({
    queryKey: queryKeys.content.eventPages,
    queryFn: ({ pageParam }) => fetchPublicEventsPage(CONTENT_PAGE_SIZE, pageParam ?? undefined),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
  const items = events.data?.pages.flatMap((page) => page.items) ?? [];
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
              Events
            </span>
          </nav>
          <header className="mt-5">
            <h1 className="font-display text-3xl font-bold text-t-ink">Events</h1>
            <p className="mt-2 text-sm text-t-muted">
              Discover upcoming events from the marketplace.
            </p>
          </header>
        </div>
        <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-6 sm:px-5 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
          <aside
            aria-label="Filters"
            className="rounded-3xl border border-t-border bg-t-surface p-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1"
          >
            <Link
              to="/dashboard/events"
              className="mb-5 flex justify-center rounded-full bg-t-primary px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110"
            >
              Submit an event
            </Link>
            <ContentFiltersPanel
              kind="events"
              items={items}
              value={filters}
              onChange={setFilters}
            />
          </aside>
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <p className="mb-6 text-sm text-t-muted" role="status" aria-live="polite">
              {events.isPending
                ? "Loading events…"
                : `${filtered.length} ${filtered.length === 1 ? "event" : "events"} shown`}
            </p>
            {events.error ? (
              <p role="alert" className="text-sm text-red-600">
                Events could not be loaded: {events.error.message}
              </p>
            ) : events.isPending ? (
              <ContentFeedSkeleton label="Loading events…" listView />
            ) : filtered.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-t-border bg-t-surface px-6 py-16 text-center">
                <p className="text-lg font-semibold text-t-ink">
                  {items.length ? "No events match" : "No published events yet"}
                </p>
                <p className="mt-1 text-sm text-t-muted">
                  {items.length
                    ? "Try changing or clearing your filters."
                    : "New events will appear here."}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                {filtered.map((item) => (
                  <EventCard key={item.id} item={item} />
                ))}
              </div>
            )}
            {events.isFetchingNextPage && (
              <ContentFeedSkeleton label="Loading more events…" className="mt-5" listView />
            )}
            {events.hasNextPage && (
              <div className="mt-8 text-center">
                <p className="mb-3 text-sm text-t-muted">
                  Filters apply to loaded events. Load more to include more results.
                </p>
                <button
                  type="button"
                  onClick={() => void events.fetchNextPage()}
                  disabled={events.isFetchingNextPage}
                  className="rounded-full border border-t-border bg-t-surface px-6 py-3 text-sm font-semibold text-t-ink transition-colors hover:border-t-primary hover:text-t-primary disabled:cursor-wait disabled:opacity-60"
                >
                  {events.isFetchingNextPage ? "Loading events…" : "Load more events"}
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </MarketplaceShell>
  );
}

function EventCard({ item }: { item: NewsItem }) {
  return (
    <Link
      to="/events/$eventId"
      params={{ eventId: item.id }}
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
            <span className="rounded-full bg-t-primary/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-t-primary">
              {item.category}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-t-muted sm:text-sm">
              <CalendarDays className="h-4 w-4 shrink-0 text-t-primary" aria-hidden />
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
        Organized by {item.source}
      </p>
    </Link>
  );
}
