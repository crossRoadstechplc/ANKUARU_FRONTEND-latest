import type { PostIntent } from "@/features/marketplace/types/commodity";
import { translate } from "@/shared/i18n/translate";

/** A visitor's journey, distinct from the intent of the listings they browse. */
export type MarketplaceMode = "buy" | "sell";

export type MarketplaceModeProps = {
  mode: MarketplaceMode;
  onModeChange: (mode: MarketplaceMode) => void;
};

/** Listings a visitor in this journey should search and browse. */
export function discoveryIntent(mode: MarketplaceMode): PostIntent {
  return mode === "buy" ? "sell" : "buy";
}

export function parseMarketplaceMode(value: unknown): MarketplaceMode | undefined {
  return value === "buy" || value === "sell" ? value : undefined;
}

export function searchPlaceholder(mode?: MarketplaceMode) {
  if (!mode) return translate("search.placeholder");
  return mode === "buy" ? translate("search.placeholderOffers") : translate("search.placeholderRequests");
}

export function searchHeading(mode: MarketplaceMode) {
  return mode === "buy" ? translate("search.headingOffers") : translate("search.headingRequests");
}

export function searchHint(mode: MarketplaceMode) {
  return mode === "buy" ? translate("search.hintOffers") : translate("search.hintRequests");
}
