import { CATEGORY_PHOTO } from "@/features/marketplace/lib/category-emoji";
import type { CategoryId } from "@/features/marketplace/types/commodity";

/** Generic illustrations for posts without a usable image. */
export const FALLBACK_IMAGE = {
  listing: "/fallback/listing.svg",
  tender: "/fallback/tender.svg",
  event: "/fallback/event.svg",
  news: "/fallback/news.svg",
} as const;

/** The commodity's example photo when there is one, else the generic listing illustration. */
export function listingFallback(categoryId: CategoryId | string | undefined): string {
  return CATEGORY_PHOTO[categoryId as CategoryId] ?? FALLBACK_IMAGE.listing;
}

export function contentFallback(kind: "tender" | "event" | "news"): string {
  return FALLBACK_IMAGE[kind];
}
