import type { MarketPost, PostIntent } from "@/features/marketplace/types/commodity";

/** How many of each category's newest listings (per side) carry the "New" ribbon. */
export const NEW_PER_CATEGORY = 4;

const isOpen = (post: MarketPost) => post.status === "Active" || post.status === "Closing Soon";

/**
 * The newest open listings on one side, spread across commodities: the newest from each
 * category first (newest category first), then the next newest of each, and so on, until
 * `count` are picked. So four picks cover four categories whenever four have listings.
 */
export function latestAcrossCategories(
  posts: MarketPost[],
  intent: PostIntent,
  count: number,
): MarketPost[] {
  const newest = posts
    .filter((post) => post.intent === intent && isOpen(post))
    .sort((a, b) => b.postedAt.localeCompare(a.postedAt));
  // Each category's listings, newest first; categories ordered by their newest listing.
  const byCategory = new Map<string, MarketPost[]>();
  for (const post of newest) {
    const list = byCategory.get(post.categoryId);
    if (list) list.push(post);
    else byCategory.set(post.categoryId, [post]);
  }
  const queues = [...byCategory.values()];
  const picked: MarketPost[] = [];
  for (let round = 0; picked.length < count; round++) {
    const layer = queues.flatMap((queue) => {
      const post = queue[round];
      return post ? [post] : [];
    });
    if (!layer.length) break;
    picked.push(...layer.slice(0, count - picked.length));
  }
  return picked;
}

/**
 * The single newest open listing of every category on one side, newest first.
 */
export function latestPerCategory(posts: MarketPost[], intent: PostIntent): MarketPost[] {
  const seen = new Set<string>();
  return posts
    .filter((post) => post.intent === intent && isOpen(post))
    .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
    .filter((post) => {
      if (seen.has(post.categoryId)) return false;
      seen.add(post.categoryId);
      return true;
    });
}

const cache = new WeakMap<MarketPost[], Set<string>>();

/**
 * The listings that carry the "New" ribbon: in every category, the four newest open
 * sell offers and the four newest open buy requests.
 */
export function newListingIds(posts: MarketPost[]): Set<string> {
  let ids = cache.get(posts);
  if (!ids) {
    const groups = new Map<string, MarketPost[]>();
    for (const post of posts) {
      if (!isOpen(post)) continue;
      const key = `${post.intent}:${post.categoryId}`;
      const list = groups.get(key);
      if (list) list.push(post);
      else groups.set(key, [post]);
    }
    ids = new Set(
      [...groups.values()].flatMap((list) =>
        list
          .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
          .slice(0, NEW_PER_CATEGORY)
          .map((post) => post.id),
      ),
    );
    cache.set(posts, ids);
  }
  return ids;
}
