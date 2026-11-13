import { useNavigate, useSearch } from "@tanstack/react-router";
import { startTransition, useMemo, useState } from "react";

import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";
import {
  countActiveFilters,
  DEFAULT_OFFER_SEARCH,
  filterMarketPosts,
  offerFilterChips,
  relaxSuggestions,
  sortMarketPosts,
  withoutFilter,
} from "@/features/marketplace/lib/market-post-filters";
import type { MarketPost, OfferSearch, OfferSort } from "@/features/marketplace/types/commodity";

/** Divides evenly into the 2-, 3- and 4-column grids. */
export const BROWSE_PAGE_SIZE = 12;
/** "Show more" loads by itself on scroll up to this many pages, then waits for a click. */
export const AUTO_LOAD_PAGES = 3;

export type IntentCounts = Record<"all" | "buy" | "sell", number>;

const NO_POSTS: MarketPost[] = [];

/**
 * The browse page's filters, sort order and paging, all kept in the URL so a
 * shared link or the back button reopens exactly the same view.
 */
export function useBrowseOffers() {
  const filters = useSearch({ from: "/explore/offers" });
  const navigate = useNavigate({ from: "/explore/offers" });
  const market = useMarketPosts({ live: true });
  const sort: OfferSort = filters.sort ?? "newest";
  const page = filters.page ?? 1;
  const visible = page * BROWSE_PAGE_SIZE;

  /*
   * Listings that arrive while the page is open wait behind a "new listings"
   * notice instead of shifting the results under the visitor. `knownIds` is
   * what the visitor has been shown; it starts as the first load.
   */
  const [knownIds, setKnownIds] = useState<ReadonlySet<string> | null>(null);
  if (knownIds === null && market.posts.length > 0) {
    setKnownIds(new Set(market.posts.map((post) => post.id)));
  }
  const { shownPosts, arrivals } = useMemo(() => {
    if (!knownIds) return { shownPosts: market.posts, arrivals: NO_POSTS };
    return {
      shownPosts: market.posts.filter((post) => knownIds.has(post.id)),
      arrivals: market.posts.filter((post) => !knownIds.has(post.id)),
    };
  }, [market.posts, knownIds]);
  const newCount = useMemo(() => filterMarketPosts(arrivals, filters).length, [arrivals, filters]);

  const posts = useMemo(
    () => sortMarketPosts(filterMarketPosts(shownPosts, filters), sort),
    [shownPosts, filters, sort],
  );

  const intentCounts = useMemo((): IntentCounts => {
    const all = filterMarketPosts(shownPosts, { ...filters, intent: "all" });
    return {
      all: all.length,
      sell: all.filter((post) => post.intent === "sell").length,
      buy: all.filter((post) => post.intent === "buy").length,
    };
  }, [shownPosts, filters]);

  /** No live listings at all, so filtering cannot help: invite the first posts instead. */
  const marketEmpty = useMemo(
    () => filterMarketPosts(shownPosts, DEFAULT_OFFER_SEARCH).length === 0,
    [shownPosts],
  );

  /** With no results: which single filter to drop to get some back. */
  const suggestions = useMemo(
    () => (posts.length === 0 && !marketEmpty ? relaxSuggestions(shownPosts, filters) : []),
    [posts.length, marketEmpty, shownPosts, filters],
  );

  const updateSearch = (next: OfferSearch) => {
    startTransition(() => {
      // Full search object; stripSearchParams on the route keeps the URL lean.
      // Filtering is not a new page: keep the scroll position (the router resets it otherwise).
      void navigate({ search: next, replace: true, resetScroll: false });
    });
  };

  /** New filters start again from the first page, in the same order. */
  const setFilters = (next: OfferSearch) => updateSearch({ ...next, sort, page: 1 });

  const reset = () =>
    setFilters({ ...DEFAULT_OFFER_SEARCH, intent: filters.intent ?? "all", sort });

  const removeFilter = (key: keyof OfferSearch) => setFilters(withoutFilter(filters, key));

  return {
    filters,
    market,
    /** The listings the visitor has been shown, before filtering. */
    shownPosts,
    posts,
    shown: posts.slice(0, visible),
    suggestions,
    /** Listings that arrived since the page opened and match the filters. */
    newCount,
    showNewListings: () => setKnownIds(new Set(market.posts.map((post) => post.id))),
    intentCounts,
    marketEmpty,
    /** Filters besides the listing type, which the tabs control. */
    advancedCount: countActiveFilters({ ...filters, intent: "all" }),
    chips: offerFilterChips(filters).filter((chip) => chip.key !== "intent"),
    canSaveSearch: !marketEmpty && countActiveFilters(filters) > 0,
    searchLabel: offerFilterChips(filters)
      .map((chip) => chip.label)
      .join(" · "),
    sort,
    setSort: (next: OfferSort) => updateSearch({ ...filters, sort: next, page: 1 }),
    page,
    showMore: () => updateSearch({ ...filters, page: page + 1 }),
    /** Jump straight to one page of results (numbered pagination). */
    setPage: (next: number) => updateSearch({ ...filters, page: Math.max(1, next) }),
    setFilters,
    setIntent: (intent: NonNullable<OfferSearch["intent"]>) => setFilters({ ...filters, intent }),
    reset,
    removeFilter,
  };
}
