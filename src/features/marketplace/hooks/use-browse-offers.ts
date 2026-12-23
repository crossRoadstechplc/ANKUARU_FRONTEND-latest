import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { startTransition, useMemo, useState } from "react";

import { fetchBrowsePage } from "@/features/marketplace/api/marketplace.api";
import { LIVE_REFRESH_MS } from "@/features/marketplace/hooks/use-market-posts";
import { browseQueryString, regionCountsById } from "@/features/marketplace/lib/browse-query";
import { listingToPost } from "@/features/marketplace/lib/listing-post";
import {
  countActiveFilters,
  DEFAULT_OFFER_SEARCH,
  offerFilterChips,
  withoutFilter,
} from "@/features/marketplace/lib/market-post-filters";
import type {
  CategoryId,
  MarketPost,
  OfferSearch,
  OfferSort,
} from "@/features/marketplace/types/commodity";
import { queryKeys } from "@/shared/api/query-keys";
import { token, track } from "@/shared/lib/analytics";

/** Listings per page: four rows of three on wide screens (and divides into 2 and 4 columns). */
export const BROWSE_PAGE_SIZE = 12;

export type IntentCounts = Record<"all" | "buy" | "sell", number>;

const NO_POSTS: MarketPost[] = [];

/**
 * The browse page's filters, sort order and paging, all kept in the URL so a
 * shared link or the back button reopens exactly the same view. The API does the
 * filtering, sorting and paging, so only one page of listings is ever loaded,
 * however large the market grows.
 */
export function useBrowseOffers() {
  const filters = useSearch({ from: "/explore/offers" });
  const navigate = useNavigate({ from: "/explore/offers" });
  const queryClient = useQueryClient();
  const sort: OfferSort = filters.sort ?? "newest";
  const page = filters.page ?? 1;

  const query = browseQueryString(filters, { sort, page, pageSize: BROWSE_PAGE_SIZE });
  const results = useQuery({
    queryKey: queryKeys.listings.browse(query),
    // Tagged with its query, so the page knows which filters the results on screen are for.
    queryFn: async () => ({ ...(await fetchBrowsePage(query)), query }),
    // The last results stay on screen while the next filter or page loads.
    placeholderData: keepPreviousData,
  });

  /*
   * Listings posted while the page is open wait behind a "new listings" notice
   * instead of shifting the results under the visitor: once a minute, the API is
   * asked only how many listings matching these filters arrived since then.
   */
  const [since, setSince] = useState(() => new Date().toISOString());
  const arrivalsQuery = browseQueryString(filters, {
    page: 1,
    pageSize: 1,
    facets: false,
    createdAfter: since,
  });
  const arrivals = useQuery({
    queryKey: queryKeys.listings.browse(arrivalsQuery),
    queryFn: () => fetchBrowsePage(arrivalsQuery),
    refetchInterval: LIVE_REFRESH_MS,
    refetchIntervalInBackground: false,
    enabled: results.isSuccess,
  });

  const data = results.data;
  const posts = useMemo(
    () => data?.items.flatMap((listing) => listingToPost(listing) ?? []) ?? NO_POSTS,
    [data],
  );
  const facets = data?.facets;
  const total = data?.total ?? 0;
  const intentCounts: IntentCounts = {
    all: (facets?.intent.buy ?? 0) + (facets?.intent.sell ?? 0),
    buy: facets?.intent.buy ?? 0,
    sell: facets?.intent.sell ?? 0,
  };
  const categoryCounts = useMemo(
    () => new Map(Object.entries(facets?.category ?? {}) as [CategoryId, number][]),
    [facets],
  );
  const regionCounts = useMemo(() => regionCountsById(facets?.region), [facets]);

  const updateSearch = (next: OfferSearch) => {
    startTransition(() => {
      // Full search object; stripSearchParams on the route keeps the URL lean.
      // Filtering is not a new page: keep the scroll position (the router resets it otherwise).
      void navigate({ search: next, replace: true, resetScroll: false });
    });
  };

  /** New filters start again from the first page, in the same order. */
  const setFilters = (next: OfferSearch) => {
    // The choices only (side, commodity, product, region, verified): never search text,
    // quantities or prices. Sorting and paging are not filters and are not reported.
    track("filter_listings", {
      listing_intent: token(next.intent, "all"),
      item_category: token(next.category, "all"),
      product: token(next.product, "all"),
      region: token(next.region, "all"),
      verified_only: next.verified === "yes",
    });
    updateSearch({ ...next, sort, page: 1 });
  };
  const reset = () =>
    setFilters({ ...DEFAULT_OFFER_SEARCH, intent: filters.intent ?? "all", sort });
  const removeFilter = (key: keyof OfferSearch) => setFilters(withoutFilter(filters, key));

  return {
    filters,
    market: {
      /** Nothing to show yet (the first load). */
      isPending: results.isPending,
      /** A new filter, sort or page is loading; the previous results are still shown. */
      isFetching: results.isFetching,
      /** The results on screen are for the previous filters; the new ones are on their way. */
      isUpdating: results.isPlaceholderData,
      /** The query the results on screen came from: changes only when new results arrive. */
      shownQuery: data?.query ?? query,
      // A failed refetch keeps showing the listings already loaded.
      error: data ? null : results.error,
    },
    /** This page's listings, already filtered and sorted. */
    posts,
    /** Listings matching the filters on every page. */
    total,
    pageCount: Math.max(1, Math.ceil(total / BROWSE_PAGE_SIZE)),
    /** Listings that arrived since the page opened and match the filters. */
    newCount: arrivals.data?.total ?? 0,
    showNewListings: () => {
      setSince(new Date().toISOString());
      void queryClient.invalidateQueries({ queryKey: queryKeys.listings.all });
    },
    intentCounts,
    /** Listings per commodity on the chosen side (the commodity pills). */
    categoryCounts,
    /** Listings per coffee region under the other filters (the filter column). */
    regionCounts,
    /** No live listings at all, so filtering cannot help: invite the first posts instead. */
    marketEmpty: facets ? facets.market_total === 0 : false,
    /** Filters besides the listing type, which the tabs control. */
    advancedCount: countActiveFilters({ ...filters, intent: "all" }),
    chips: offerFilterChips(filters).filter((chip) => chip.key !== "intent"),
    canSaveSearch: (facets?.market_total ?? 0) > 0 && countActiveFilters(filters) > 0,
    searchLabel: offerFilterChips(filters)
      .map((chip) => chip.label)
      .join(" · "),
    sort,
    setSort: (next: OfferSort) => updateSearch({ ...filters, sort: next, page: 1 }),
    page,
    /** Jump straight to one page of results (numbered pagination). */
    setPage: (next: number) => updateSearch({ ...filters, page: Math.max(1, next) }),
    setFilters,
    setIntent: (intent: NonNullable<OfferSearch["intent"]>) => setFilters({ ...filters, intent }),
    reset,
    removeFilter,
  };
}

/** Featured listings for the banner, chosen by the API: own photo, then verified, then newest. */
export function useFeaturedPosts(intent: NonNullable<OfferSearch["intent"]>, limit: number) {
  const query = browseQueryString(
    { intent, status: "active-only" },
    { sort: "featured", page: 1, pageSize: limit, facets: false },
  );
  const featured = useQuery({
    queryKey: queryKeys.listings.browse(query),
    queryFn: () => fetchBrowsePage(query),
    placeholderData: keepPreviousData,
  });
  const posts = useMemo(
    () => featured.data?.items.flatMap((listing) => listingToPost(listing) ?? []) ?? NO_POSTS,
    [featured.data],
  );
  return { posts, isPending: featured.isPending };
}
