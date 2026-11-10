import type { OfferSort } from "@/features/marketplace/types/commodity";

/** The ways browse results can be ordered. */
export const SORT_OPTIONS: { value: OfferSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "closing", label: "Closing soon first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "quantity", label: "Largest quantity" },
];
