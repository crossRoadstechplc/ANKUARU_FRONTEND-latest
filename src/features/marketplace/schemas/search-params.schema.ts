import { z } from "zod";

import {
  CATEGORIES,
  COFFEE_GRADES,
  COFFEE_PROCESSES,
  COFFEE_REGIONS,
  COFFEE_TRANSACTIONS,
} from "@/features/marketplace/data/commodity-taxonomy";
import type { MarketplaceMode } from "@/features/marketplace/lib/marketplace-mode";
import type { OfferSearch } from "@/features/marketplace/types/commodity";
import { oneOf } from "@/shared/lib/validation";

const MODES = ["buy", "sell"] as const;
const ids = <T extends { id: string }>(rows: readonly T[]): T["id"][] => rows.map((row) => row.id);
/** Free text from the URL; missing or malformed becomes "". */
const text = z
  .string()
  .optional()
  .catch(undefined)
  .transform((value) => value ?? "");

type Schema<T> = z.ZodType<T, z.ZodTypeDef, unknown>;

export type IntentSearch = { intent?: MarketplaceMode | undefined };
/** `?intent=buy|sell` on posting links; anything else means "not chosen". */
export const intentSearchSchema: Schema<IntentSearch> = z.object({
  intent: oneOf(MODES, undefined),
});

export type ListingWorkspaceSearch = {
  intent?: MarketplaceMode | undefined;
  create?: "1" | undefined;
  /** A listing whose details drawer is open. */
  listing?: string | undefined;
};
/** Legacy create links and the selected details drawer for My Listings. */
export const listingWorkspaceSearchSchema: Schema<ListingWorkspaceSearch> = z.object({
  intent: oneOf(MODES, undefined),
  create: oneOf(["1"] as const, undefined),
  listing: z.string().min(1).max(200).optional().catch(undefined),
});

export type HomeSearch = { mode?: MarketplaceMode | undefined };
/** `?mode=buy|sell` on the homepage: the visitor's chosen side. */
export const homeSearchSchema: Schema<HomeSearch> = z.object({ mode: oneOf(MODES, undefined) });

export const NEWS_CATEGORIES = ["Market", "Origins", "Platform", "Export", "Policy"] as const;
export type NewsSearch = { category?: (typeof NEWS_CATEGORIES)[number] | undefined };
export const newsSearchSchema: Schema<NewsSearch> = z.object({
  category: oneOf(NEWS_CATEGORIES, undefined),
});

export const DEFAULT_OFFER_SEARCH: OfferSearch = {
  intent: "all",
  category: "all",
  product: "all",
  region: "all",
  grade: "all",
  process: "all",
  transaction: "all",
  quantity: "",
  qtyMin: "",
  qtyMax: "",
  status: "active-only",
  q: "",
  priceMax: "",
  verified: "all",
  ready: "all",
  sort: "newest",
  page: 1,
};

/** Highest page a link may ask for; larger values are clamped. The marketplace shows 3 listings a page. */
const MAX_RESULT_PAGES = 1000;

/** Marketplace filters in the URL; unknown or invalid values fall back to the defaults. */
export const offerSearchSchema: Schema<OfferSearch> = z.object({
  intent: oneOf(["buy", "sell", "all"] as const, "all"),
  category: oneOf(["all", ...ids(CATEGORIES)] as const, "all"),
  product: z
    .string()
    .min(1)
    .optional()
    .catch(undefined)
    .transform((value) => value ?? "all"),
  region: oneOf(["all", ...ids(COFFEE_REGIONS)] as const, "all"),
  grade: oneOf(["all", ...COFFEE_GRADES] as const, "all"),
  process: oneOf(["all", ...ids(COFFEE_PROCESSES)] as const, "all"),
  transaction: oneOf(["all", ...ids(COFFEE_TRANSACTIONS)] as const, "all"),
  quantity: text,
  qtyMin: text,
  qtyMax: text,
  status: oneOf(
    ["all", "active-only", "Active", "Closing Soon", "Expired", "Closed"] as const,
    "active-only",
  ),
  q: text,
  priceMax: text,
  verified: oneOf(["all", "yes"] as const, "all"),
  ready: oneOf(["all", "yes"] as const, "all"),
  sort: oneOf(
    ["newest", "oldest", "closing", "price-asc", "price-desc", "quantity"] as const,
    "newest",
  ),
  page: z.coerce
    .number()
    .int()
    .min(1)
    .catch(1)
    .transform((value) => Math.min(value, MAX_RESULT_PAGES)),
});

/*
 * Route `validateSearch` functions. Every field recovers from bad input, so a
 * malformed link opens the page with defaults instead of an error; unknown
 * params are dropped. They are typed here, not inferred in the route, because
 * TanStack Router cannot infer search types through a generic helper.
 */
type SearchParams = Record<string, unknown>;

export const validateIntentSearch = (search: SearchParams): IntentSearch =>
  intentSearchSchema.parse(search);
export const validateListingWorkspaceSearch = (search: SearchParams): ListingWorkspaceSearch =>
  listingWorkspaceSearchSchema.parse(search);
export const validateHomeSearch = (search: SearchParams): HomeSearch =>
  homeSearchSchema.parse(search);
export const validateNewsSearch = (search: SearchParams): NewsSearch =>
  newsSearchSchema.parse(search);
/** Parses URL search params into shareable marketplace filters. */
export const parseOfferSearch = (search: SearchParams): OfferSearch =>
  offerSearchSchema.parse(search);
