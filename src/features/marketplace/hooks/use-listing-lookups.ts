import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { fetchBrowsePage, type BrowseResponse } from "@/features/marketplace/api/marketplace.api";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import { listingToPost } from "@/features/marketplace/lib/listing-post";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { queryKeys } from "@/shared/api/query-keys";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

/**
 * Small questions about the market, each answered by the server's browse
 * endpoint, so no page has to download every listing to answer them.
 */

/** The most listings the browse endpoint returns at once. */
const MAX_PAGE_SIZE = 48;
const NO_POSTS: MarketPost[] = [];
/** The categories the site shows; listings in any other are left out, as on the browse page. */
const KNOWN_CATEGORIES = CATEGORIES.map((category) => category.id).join(",");

function browse(params: Record<string, string>): Promise<BrowseResponse> {
  return fetchBrowsePage(
    new URLSearchParams({ categories: KNOWN_CATEGORIES, facets: "0", ...params }).toString(),
  );
}

const toPosts = (response: BrowseResponse) =>
  response.items.flatMap((listing) => listingToPost(listing) ?? []);

/** Live listings in the same category as `post`, newest first. */
export function useSimilarPosts(post: MarketPost, limit = 3) {
  const params = {
    category: post.categoryId,
    exclude: post.id,
    page_size: String(limit),
  };
  const { data } = useQuery({
    queryKey: queryKeys.listings.browse(new URLSearchParams(params).toString()),
    queryFn: () => browse(params),
    select: toPosts,
  });
  return data ?? NO_POSTS;
}

/** The saved listings that are still live, in pages of the endpoint's maximum size. */
export function useSavedPosts(ids: string[]) {
  const sorted = [...ids].sort();
  const query = useQuery({
    queryKey: [...queryKeys.listings.all, "saved", sorted] as const,
    queryFn: async () => {
      const chunks: string[][] = [];
      for (let i = 0; i < sorted.length; i += MAX_PAGE_SIZE)
        chunks.push(sorted.slice(i, i + MAX_PAGE_SIZE));
      const pages = await Promise.all(
        chunks.map((chunk) => browse({ ids: chunk.join(","), page_size: String(MAX_PAGE_SIZE) })),
      );
      return pages.flatMap(toPosts);
    },
    enabled: sorted.length > 0,
  });
  return { posts: query.data ?? NO_POSTS, isPending: sorted.length > 0 && query.isPending };
}

/**
 * Live listings matching a search as it is typed, searched by the server.
 * Asks for one more than `limit`, so callers can tell there are more.
 */
export function useListingSearch(term: string, limit: number, enabled: boolean) {
  const q = useDebouncedValue(term.trim());
  const params = { q, page_size: String(limit + 1) };
  const query = useQuery({
    queryKey: queryKeys.listings.browse(new URLSearchParams(params).toString()),
    queryFn: () => browse(params),
    select: toPosts,
    enabled: enabled && q.length > 0,
    placeholderData: keepPreviousData,
  });
  return {
    posts: q ? (query.data ?? NO_POSTS) : NO_POSTS,
    isPending: q !== term.trim() || (q.length > 0 && query.isPending),
  };
}

/** The categories that have live listings, for "Browse by category". */
export function useListedCategories(enabled: boolean) {
  const params = { page_size: "1", facets: "1" };
  const { data } = useQuery({
    queryKey: queryKeys.listings.browse(new URLSearchParams(params).toString()),
    queryFn: () => browse(params),
    select: (response) => new Set(Object.keys(response.facets?.category ?? {})),
    enabled,
    staleTime: 5 * 60_000,
  });
  return data;
}
