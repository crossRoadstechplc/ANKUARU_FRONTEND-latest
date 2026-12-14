import {
  formatQuantity,
  gradeDisplay,
  processLabel,
  regionLabel,
  unitLabel,
} from "@/features/marketplace/lib/commodity-labels";
import { isReadyToShip } from "@/features/marketplace/lib/market-post-filters";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { dateFormat, formatNumber, translate } from "@/shared/i18n/translate";

const availableFromFormat = dateFormat({ day: "numeric", month: "short", timeZone: "UTC" });

/** The short facts a listing card or preview shows, worded the same everywhere. */
export function listingSummary(post: MarketPost) {
  const quantity =
    post.quantityValue != null && post.quantityUnit
      ? `${formatNumber(post.quantityValue)} ${unitLabel(post.quantityUnit)}`
      : formatQuantity(post);
  const location =
    post.region && post.region !== "any-region"
      ? translate("market.inEthiopia", { place: regionLabel(post.region) })
      : translate("card.ethiopia");
  const ready = isReadyToShip(post);
  const availability = ready
    ? translate("market.readyNow")
    : post.availableFrom
      ? translate("market.availableFrom", {
          date: availableFromFormat.format(new Date(post.availableFrom)),
        })
      : undefined;
  const specs = [
    post.grade ? gradeDisplay(post.grade) : undefined,
    post.process ? processLabel(post.process) : undefined,
  ]
    .filter(Boolean)
    .join(" · ");
  const publisher = post.verifiedSupplier
    ? post.publisherType === "buyer"
      ? translate("market.verifiedBuyer")
      : translate("market.verifiedSeller")
    : post.publisherType === "buyer"
      ? translate("market.buyerListing")
      : translate("market.sellerListing");
  return { quantity, location, ready, availability, specs, publisher };
}
