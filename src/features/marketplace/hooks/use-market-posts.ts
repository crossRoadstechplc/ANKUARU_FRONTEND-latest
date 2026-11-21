import { queryOptions, useQuery } from "@tanstack/react-query";

import { fetchListing, fetchListings } from "@/features/marketplace/api/marketplace.api";
import { listingToPost } from "@/features/marketplace/lib/listing-post";
import { newListingIds } from "@/features/marketplace/lib/new-listings";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { queryKeys } from "@/shared/api/query-keys";

/**
 * Public marketplace posts come only from active, verified listings in the API.
 */
export const marketPostsQuery = queryOptions({
  queryKey: queryKeys.listings.all,
  queryFn: async (): Promise<MarketPost[]> => {
    return (await fetchListings()).flatMap((listing) => listingToPost(listing) ?? []);
  },
});

/** One live, verified listing, or null when it is missing or no longer public. */
export const marketPostQuery = (postId: string) =>
  queryOptions({
    queryKey: queryKeys.listings.detail(postId),
    queryFn: async (): Promise<MarketPost | null> => {
      const listing = await fetchListing(postId);
      return listing ? listingToPost(listing) : null;
    },
  });

const NO_POSTS: MarketPost[] = [];

/** How often an open browse page checks for new listings. */
export const LIVE_REFRESH_MS = 60_000;

/**
 * The market's posts; empty while loading or when the API cannot be reached.
 * With `live`, it checks for new listings every minute while the tab is visible.
 */
export function useMarketPosts({ live = false }: { live?: boolean } = {}) {
  const query = useQuery({
    ...marketPostsQuery,
    ...(live ? { refetchInterval: LIVE_REFRESH_MS, refetchIntervalInBackground: false } : {}),
  });
  return {
    posts: query.data ?? NO_POSTS,
    isPending: query.isPending,
    isFetching: query.isFetching,
    // A failed refetch keeps showing the listings already loaded.
    error: query.data ? null : query.error,
  };
}

/** Whether a listing is one of the newest that carry the "New" ribbon. */
export function useIsNewListing(postId: string): boolean {
  const { posts } = useMarketPosts();
  return newListingIds(posts).has(postId);
}
