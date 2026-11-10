import {
  formatQuantity,
  gradeDisplay,
  regionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import { isReadyToShip } from "@/features/marketplace/lib/market-post-filters";
import type { MarketPost } from "@/features/marketplace/types/commodity";

const availableFromFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** The short facts a listing card or preview shows, worded the same everywhere. */
export function listingSummary(post: MarketPost) {
  const quantity =
    post.quantityValue != null && post.quantityUnit
      ? `${post.quantityValue} ${post.quantityUnit}`
      : formatQuantity(post);
  const location =
    post.region && post.region !== "any-region"
      ? `${regionLabel(post.region)}, Ethiopia`
      : "Ethiopia";
  const ready = isReadyToShip(post);
  const availability = ready
    ? "Ready now"
    : post.availableFrom
      ? `From ${availableFromFormat.format(new Date(post.availableFrom))}`
      : undefined;
  const specs = [
    post.grade ? gradeDisplay(post.grade) : undefined,
    post.process ? post.process.charAt(0).toUpperCase() + post.process.slice(1) : undefined,
  ]
    .filter(Boolean)
    .join(" · ");
  const publisher = post.verifiedSupplier
    ? `Verified ${post.publisherType}`
    : post.publisherType === "buyer"
      ? "Buyer listing"
      : "Seller listing";
  return { quantity, location, ready, availability, specs, publisher };
}
