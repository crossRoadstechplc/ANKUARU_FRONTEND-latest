import { SearchX } from "lucide-react";
import { useEffect, useRef } from "react";

import { ListingGridSkeleton } from "@/features/marketplace/components/skeletons/listing-grid-skeleton";
import { OffersListingCard } from "@/features/marketplace/components/offers-listing-card";
import { PostAuthLink } from "@/features/marketplace/components/post-auth-link";
import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import type { RelaxSuggestion } from "@/features/marketplace/lib/market-post-filters";
import { MAX_COMPARE, useCompareStore } from "@/features/marketplace/stores/compare-store";
import type { MarketPost, OfferSearch } from "@/features/marketplace/types/commodity";
import { cn } from "@/shared/lib/utils";

const panel = "mt-3 rounded-xl border border-t-border bg-t-surface px-5 py-10 text-center text-sm";

/** Loading, error and empty states, or the listing grid with "Show more". */
export function OfferResults({
  status,
  refreshing,
  marketEmpty,
  intent,
  posts,
  shown,
  pageSize,
  listView,
  showPrices,
  suggestions = [],
  autoLoad = false,
  onReset,
  onRemoveFilter,
  onShowMore,
  onQuickView,
}: {
  status: "pending" | "error" | "success";
  /** A background refetch is running; the listings stay visible meanwhile. */
  refreshing: boolean;
  marketEmpty: boolean;
  intent: OfferSearch["intent"];
  posts: MarketPost[];
  shown: MarketPost[];
  pageSize: number;
  listView: boolean;
  showPrices: boolean;
  /** With no results: single filters whose removal brings listings back. */
  suggestions?: RelaxSuggestion[];
  /** Load the next page when the end of the list scrolls into view. */
  autoLoad?: boolean;
  onReset: () => void;
  onRemoveFilter?: (key: keyof OfferSearch) => void;
  onShowMore: () => void;
  onQuickView?: (postId: string) => void;
}) {
  const { savedIds, toggleSaved } = useSavedListings();
  const compareIds = useCompareStore((state) => state.ids);
  const toggleCompare = useCompareStore((state) => state.toggle);
  const hasMore = shown.length < posts.length;

  // Near the end of the list, load the next page without a click.
  const sentinel = useRef<HTMLDivElement>(null);
  const canAutoLoad = status === "success" && autoLoad && hasMore;
  const showMoreRef = useRef(onShowMore);
  useEffect(() => {
    showMoreRef.current = onShowMore;
  });
  useEffect(() => {
    const element = sentinel.current;
    if (!canAutoLoad || !element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) showMoreRef.current();
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
    // Re-observe after each page so a still-visible end loads the next one.
  }, [canAutoLoad, shown.length]);

  // Only the first load shows placeholders; refetches keep the current listings on screen.
  if (status === "pending") {
    return <ListingGridSkeleton count={pageSize} listView={listView} className="mt-3" />;
  }
  if (status === "error") {
    return (
      <p className={cn(panel, "font-semibold text-red-600")} role="alert">
        The market could not be loaded. Check your connection and try again.
      </p>
    );
  }
  if (marketEmpty) {
    return (
      <p className="mt-3 rounded-xl border border-dashed border-t-border bg-t-surface px-5 py-10 text-center text-sm text-t-muted">
        No listings yet. New offers and requests will appear here.
      </p>
    );
  }
  if (posts.length === 0) {
    return (
      <div className="mt-3 flex min-h-80 flex-col items-center justify-center rounded-xl border border-dashed border-t-border bg-t-surface px-5 py-10 text-center">
        <SearchX className="mb-3 h-8 w-8 text-t-muted" aria-hidden />
        <h3 className="font-semibold">No matching listings</h3>
        {suggestions.length > 0 && onRemoveFilter ? (
          <>
            <p className="mt-2 text-sm text-t-muted">Remove one filter to see listings:</p>
            <ul aria-label="Filters to remove" className="mt-3 flex flex-wrap justify-center gap-2">
              {suggestions.map((suggestion) => (
                <li key={suggestion.key}>
                  <button
                    type="button"
                    onClick={() => onRemoveFilter(suggestion.key)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-t-primary/25 bg-t-primary/5 px-4 text-sm font-medium text-t-primary hover:bg-t-primary hover:text-white"
                  >
                    <span className="line-through decoration-1">{suggestion.label}</span>
                    <span aria-hidden>→</span>
                    {suggestion.count} {suggestion.count === 1 ? "listing" : "listings"}
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-2 text-sm text-t-muted">
            Try another commodity or origin, or clear your filters.
          </p>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="min-h-11 rounded-lg border border-t-border px-4 text-sm font-semibold"
          >
            Clear filters
          </button>
          <PostAuthLink
            {...(intent === "buy" || intent === "sell" ? { intent } : {})}
            className="inline-flex min-h-11 items-center rounded-lg bg-t-primary px-4 text-sm font-semibold text-white"
          >
            Post listing
          </PostAuthLink>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        aria-busy={refreshing}
        className={cn(
          "mt-3 grid gap-3",
          listView ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4",
        )}
      >
        {shown.map((post) => {
          const selected = compareIds.includes(post.id);
          return (
            <OffersListingCard
              key={post.id}
              post={post}
              showPrices={showPrices}
              saved={savedIds.includes(post.id)}
              onSave={() => toggleSaved(post.id)}
              {...(onQuickView ? { onQuickView: () => onQuickView(post.id) } : {})}
              compare={{
                selected,
                disabled: !selected && compareIds.length >= MAX_COMPARE,
                onToggle: () => toggleCompare(post.id),
              }}
              listView={listView}
            />
          );
        })}
      </div>
      <div ref={sentinel} aria-hidden />
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-t-border pt-4">
        <p className="text-xs text-t-muted">
          Showing {shown.length} of {posts.length} listings
        </p>
        {hasMore && (
          <button
            type="button"
            onClick={onShowMore}
            className="min-h-10 rounded-lg border border-t-border bg-t-surface px-5 text-xs font-semibold text-t-primary"
          >
            Show {Math.min(pageSize, posts.length - shown.length)} more listings
          </button>
        )}
      </div>
    </>
  );
}
