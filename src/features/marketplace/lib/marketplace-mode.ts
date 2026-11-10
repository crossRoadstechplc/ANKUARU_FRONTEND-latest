import type { PostIntent } from "@/features/marketplace/types/commodity";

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
  if (!mode) return "Search coffee, sesame, teff…";
  return mode === "buy"
    ? "Search offers: coffee, sesame, Guji…"
    : "Search requests: coffee, sesame, Guji…";
}

export function searchHeading(mode: MarketplaceMode) {
  return mode === "buy" ? "Search available sell offers" : "Search open buy requests";
}

export function searchHint(mode: MarketplaceMode) {
  return mode === "buy"
    ? "Find lots posted by exporters, cooperatives, and aggregators."
    : "Find RFQs from importers and processors looking for supply.";
}
