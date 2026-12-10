import {
  CATEGORIES,
  COFFEE_PROCESSES,
  COFFEE_REGIONS,
  COFFEE_TRANSACTIONS,
  getProductsForCategory,
} from "@/features/marketplace/data/commodity-taxonomy";
import type { CoffeeRegion, OfferSearch, OfferSort } from "@/features/marketplace/types/commodity";

/**
 * The browse filters as the API's query string. Stored values come in more than
 * one spelling (an option's id or its name), so each choice is sent with all of
 * them, matching how a listing is read for display.
 */
export function browseQueryString(
  filters: OfferSearch,
  {
    sort = filters.sort ?? "newest",
    page = filters.page ?? 1,
    pageSize,
    facets = true,
    createdAfter,
  }: {
    sort?: OfferSort | "featured";
    page?: number;
    pageSize: number;
    facets?: boolean;
    createdAfter?: string | undefined;
  },
): string {
  const params = new URLSearchParams();
  const set = (key: string, value: string | undefined | null) => {
    const trimmed = value?.trim();
    if (trimmed) params.set(key, trimmed);
  };
  const chosen = <T extends string>(value: T | "all" | undefined) =>
    value && value !== "all" ? value : undefined;
  const spell = (key: string, id: string | undefined, name?: string) => {
    if (!id) return;
    params.set(
      key,
      [...new Set([id, name].filter(Boolean).map((v) => v!.toLowerCase()))].join(","),
    );
  };

  params.set("categories", CATEGORIES.map((category) => category.id).join(","));
  set("intent", chosen(filters.intent));
  const category = chosen(filters.category);
  set("category", category);
  const product = chosen(filters.product);
  if (product) {
    const def = category
      ? getProductsForCategory(category).find((item) => item.id === product)
      : undefined;
    spell("product", product, def?.name);
  }
  const region = chosen(filters.region);
  spell("region", region, COFFEE_REGIONS.find((item) => item.id === region)?.name);
  set("grade", chosen(filters.grade));
  const process = chosen(filters.process);
  spell("process", process, COFFEE_PROCESSES.find((item) => item.id === process)?.name);
  const transaction = chosen(filters.transaction);
  spell(
    "transaction",
    transaction,
    COFFEE_TRANSACTIONS.find((item) => item.id === transaction)?.name,
  );
  set("status", filters.status ?? "active-only");
  set("q", filters.q);
  set("quantity", filters.quantity);
  set("qty_min", filters.qtyMin?.replace(/,/g, ""));
  set("qty_max", filters.qtyMax?.replace(/,/g, ""));
  set("price_max", filters.priceMax);
  if (filters.verified === "yes") params.set("verified", "yes");
  if (filters.ready === "yes") params.set("ready", "yes");
  set("created_after", createdAfter);
  params.set("sort", sort);
  params.set("page", String(Math.max(1, page)));
  params.set("page_size", String(pageSize));
  if (!facets) params.set("facets", "0");
  return params.toString();
}

/** Region counts from the API (keyed as stored) by region id; unknown spellings are left out. */
export function regionCountsById(stored: Record<string, number> | undefined) {
  const counts = new Map<CoffeeRegion, number>();
  for (const [value, count] of Object.entries(stored ?? {})) {
    const region = COFFEE_REGIONS.find(
      (item) => item.id === value || item.name.toLowerCase() === value,
    );
    if (region) counts.set(region.id, (counts.get(region.id) ?? 0) + count);
  }
  return counts;
}
