import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { readable, type Tally } from "@/features/dashboard/lib/listing-alert-options";
import { fetchListingOptions, type ListingTally } from "@/features/marketplace/api/marketplace.api";
import { ALL_PRODUCTS } from "@/features/marketplace/data/commodity-taxonomy";
import { queryKeys } from "@/shared/api/query-keys";

export type MarketOptions = {
  categories: Tally;
  products: Map<string, Tally>;
  regions: Map<string, Tally>;
};

/** Values that stand for "anything", never offered as a suggestion. */
const CATCH_ALL = new Set(["general", "any region"]);

/** Server counts per category, keyed by each value's readable name. */
function byCategory(rows: ListingTally[]): Map<string, Tally> {
  const tallies = new Map<string, Tally>();
  for (const row of rows) {
    const name = readable(row.name);
    if (!name || CATCH_ALL.has(name.toLowerCase())) continue;
    const tally = tallies.get(row.category) ?? new Map<string, number>();
    tally.set(name, (tally.get(name) ?? 0) + row.count);
    tallies.set(row.category, tally);
  }
  return tallies;
}

/**
 * What is listed right now, per category: drives the alert form's suggestions and
 * counts. The server does the counting, so the form never loads the listings.
 */
export function useMarketOptions(): MarketOptions {
  const { data } = useQuery({
    queryKey: queryKeys.listings.options,
    queryFn: fetchListingOptions,
    staleTime: 5 * 60_000,
  });
  return useMemo(() => {
    const products = byCategory(data?.products ?? []);
    // Catalog products are offered even before anyone lists them.
    for (const product of ALL_PRODUCTS) {
      if (product.id === "general") continue;
      const tally = products.get(product.categoryId) ?? new Map<string, number>();
      if (!tally.has(product.name)) tally.set(product.name, 0);
      products.set(product.categoryId, tally);
    }
    return {
      categories: new Map(Object.entries(data?.categories ?? {})),
      products,
      regions: byCategory(data?.regions ?? []),
    };
  }, [data]);
}
