import type { MessageKey } from "@/shared/i18n/use-language";

/** ANKUARU commodity classification — Phase 1 focuses on Coffee. */

export type PostIntent = "buy" | "sell";

export type CategoryId =
  | "coffee"
  | "spices-herbs"
  | "pulses-legumes"
  | "vegetables"
  | "oil-seeds"
  | "fruit-crops"
  | "root-crops"
  | "building-materials"
  | "grains-cereals";

export type CoffeeProductId = "export-coffee" | "roasted-coffee" | "reject-coffee";

export type CoffeeRegion =
  | "yirgacheffe"
  | "kochere"
  | "guji"
  | "limu"
  | "godere"
  | "anderacha"
  | "bebeka"
  | "east-wollega"
  | "tepi"
  | "jimma"
  | "bale"
  | "wenago"
  | "gelana-abaya"
  | "sidama"
  | "kaffa"
  | "yeki"
  | "bench-maji"
  | "kelem-wollega"
  | "gimbi"
  | "lekempti"
  | "harar"
  | "forest"
  | "illubabor"
  | "any-region";

export type CoffeeGrade = "1" | "2" | "3" | "4" | "5" | "NG" | "UG";

export type CoffeeProcess = "washed" | "unwashed" | "fermented";

export type CoffeeTransaction = "horizontal" | "vertical";

export type PostStatus = "Active" | "Closing Soon" | "Expired" | "Closed";

export type MarketPost = {
  id: string;
  reference: string;
  intent: PostIntent;

  categoryId: CategoryId;
  productId: string;
  productName: string;
  productNameAm?: string;

  /** Coffee-specific structured properties */
  region?: CoffeeRegion;
  grade?: CoffeeGrade;
  process?: CoffeeProcess;
  transaction?: CoffeeTransaction;
  quantity?: string;
  quantityValue?: number;
  quantityUnit?: string;

  /** Pricing — omit or null for “Price on request” */
  priceAmount?: number | null;
  /** ISO 4217 code; USD when omitted. */
  priceCurrency?: string;
  priceUnit?: string;
  availableFrom?: string;
  packaging?: string;

  description?: string;
  imageUrl?: string;

  publisherType: "buyer" | "seller";
  displayName: string;
  phoneVerified: boolean;
  verifiedSupplier?: boolean;
  responseTime?: string;
  memberSince?: string;
  activeListings?: number;

  postedAt: string;
  status: PostStatus;
};

export type BilingualLabel = {
  id: string;
  name: string;
  nameAm?: string;
  /** The name in every interface language (shared/i18n/messages/market.ts). */
  key?: MessageKey;
};

export type CategoryDef = BilingualLabel & {
  id: CategoryId;
};

export type ProductDef = BilingualLabel & {
  categoryId: CategoryId;
};

export type OfferSearch = {
  intent?: PostIntent | "all";
  category?: CategoryId | "all";
  product?: string | "all";
  region?: CoffeeRegion | "all";
  grade?: CoffeeGrade | "all";
  process?: CoffeeProcess | "all";
  transaction?: CoffeeTransaction | "all";
  quantity?: string;
  /** Quantity range in kilograms; blank for no bound. */
  qtyMin?: string;
  qtyMax?: string;
  status?: PostStatus | "all" | "active-only";
  q?: string;
  priceMax?: string;
  verified?: "all" | "yes";
  /** Available now: `availableFrom` is today or earlier. */
  ready?: "all" | "yes";
  /** Result order. Not a filter: kept when filters change or are cleared. */
  sort?: OfferSort;
  /** How many pages of results are shown ("Show more"); resets when filters change. */
  page?: number;
};

export type OfferSort = "newest" | "oldest" | "closing" | "price-asc" | "price-desc" | "quantity";
