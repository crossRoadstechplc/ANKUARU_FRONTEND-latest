import type { OfferSort } from "@/features/marketplace/types/commodity";
import type { MessageKey } from "@/shared/i18n/use-language";

/** The ways browse results can be ordered; `label` is a message key. */
export const SORT_OPTIONS: { value: OfferSort; label: MessageKey }[] = [
  { value: "newest", label: "sort.newest" },
  { value: "oldest", label: "sort.oldest" },
  { value: "closing", label: "sort.closing" },
  { value: "price-asc", label: "sort.priceAsc" },
  { value: "price-desc", label: "sort.priceDesc" },
  { value: "quantity", label: "sort.quantity" },
];
