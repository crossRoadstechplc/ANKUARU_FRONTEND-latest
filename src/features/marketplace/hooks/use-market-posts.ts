import { queryOptions, useQuery } from "@tanstack/react-query";

import {
  fetchCategoryListings,
  fetchListing,
  fetchListings,
  fetchNewListingIds,
} from "@/features/marketplace/api/marketplace.api";
import { listingToPost } from "@/features/marketplace/lib/listing-post";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import type { MarketPost, PostIntent } from "@/features/marketplace/types/commodity";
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

const isOpen = (post: MarketPost) => post.status === "Active" || post.status === "Closing Soon";

/**
 * The newest open listing of every category in the category list, on one side,
 * newest first. Each category is asked for on its own, so a busy category can never
 * push a quieter one off the home page. A category with no open listing is left out.
 */
export function useLatestPerCategory(intent: PostIntent) {
  const query = useQuery({
    queryKey: queryKeys.listings.latestPerCategory(intent),
    queryFn: async (): Promise<MarketPost[]> => {
      const perCategory = await Promise.all(
        CATEGORIES.map(async (category) => {
          const listings = await fetchCategoryListings(intent, category.id);
          for (const listing of listings) {
            const post = listingToPost(listing);
            if (post && post.intent === intent && isOpen(post)) return post;
          }
          return null;
        }),
      );
      return perCategory
        .filter((post): post is MarketPost => post !== null)
        .sort((a, b) => b.postedAt.localeCompare(a.postedAt));
    },
    refetchInterval: LIVE_REFRESH_MS,
    refetchIntervalInBackground: false,
  });
  return {
    posts: query.data ?? NO_POSTS,
    isPending: query.isPending,
    error: query.data ? null : query.error,
  };
}

const toIdSet = (ids: string[]) => new Set(ids);

/**
 * Whether a listing is one of the newest that carry the "New" ribbon. The server
 * picks them; every card shares one cached request.
 */
export function useIsNewListing(postId: string): boolean {
  const { data } = useQuery({
    queryKey: queryKeys.listings.newIds,
    queryFn: fetchNewListingIds,
    select: toIdSet,
    staleTime: LIVE_REFRESH_MS,
  });
  return data?.has(postId) ?? false;
}
