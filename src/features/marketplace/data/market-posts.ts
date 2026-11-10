import type { MarketPost } from "@/features/marketplace/types/commodity";
import { DEMO_DATA_ENABLED } from "@/shared/lib/demo-mode";
import { demoMarketPosts } from "@/shared/data/demo";

/** Optional fixtures; public listing queries load directly from the API. */
export const marketPosts: MarketPost[] = DEMO_DATA_ENABLED ? demoMarketPosts : [];

export function getSimilarPosts(posts: MarketPost[], post: MarketPost, limit = 3): MarketPost[] {
  return posts
    .filter(
      (p) =>
        p.id !== post.id &&
        p.status === "Active" &&
        (p.categoryId === post.categoryId || p.region === post.region),
    )
    .slice(0, limit);
}
