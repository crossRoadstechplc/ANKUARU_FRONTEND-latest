import { CATEGORY_PHOTO } from "@/features/marketplace/lib/category-emoji";
import type { CategoryId } from "@/features/marketplace/types/commodity";

/** Generic illustrations for posts without a usable image. */
export const FALLBACK_IMAGE = {
  listing: "/fallback/listing.svg",
  tender: "/fallback/tender.svg",
  event: "/fallback/event.svg",
  news: "/fallback/news.svg",
} as const;

/** Example photos for particular products, matched by a word in the product's id or name. */
const PRODUCT_PHOTOS: { match: RegExp; photos: string[] }[] = [
  {
    match: /cement/i,
    photos: ["/marketplace/sample-cement-1.jpg", "/marketplace/sample-cement-2.jpg"],
  },
];

type FallbackPost = {
  id?: string;
  categoryId?: CategoryId | string;
  productId?: string;
  productName?: string;
};

/** The same listing always gets the same one of several photos. */
function pick(photos: string[], key = "") {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return photos[Math.abs(hash) % photos.length]!;
}

/**
 * The product's example photo when there is one (e.g. cement), else the commodity's,
 * else the generic listing illustration. Accepts a listing or just its category id.
 */
export function listingFallback(post: FallbackPost | CategoryId | string | undefined): string {
  const listing: FallbackPost = typeof post === "object" ? post : post ? { categoryId: post } : {};
  const product = `${listing.productId ?? ""} ${listing.productName ?? ""}`;
  const byProduct = PRODUCT_PHOTOS.find(({ match }) => match.test(product));
  if (byProduct) return pick(byProduct.photos, listing.id);
  return CATEGORY_PHOTO[listing.categoryId as CategoryId] ?? FALLBACK_IMAGE.listing;
}

export function contentFallback(kind: "tender" | "event" | "news"): string {
  return FALLBACK_IMAGE[kind];
}
