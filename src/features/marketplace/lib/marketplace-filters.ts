import type {
  CoffeeLot,
  MarketplaceFilters,
  Supplier,
} from "@/features/marketplace/types/marketplace";

export const DEFAULT_FILTERS: MarketplaceFilters = {
  search: "",
  origin: "All",
  processingMethod: "All",
  grade: "All",
  sort: "featured",
};

export function getSupplierName(suppliers: Supplier[], supplierId: string): string {
  return suppliers.find((s) => s.id === supplierId)?.name ?? "Unknown supplier";
}

export function filterAndSortLots(
  lots: CoffeeLot[],
  filters: MarketplaceFilters,
  suppliers: Supplier[],
): CoffeeLot[] {
  const query = filters.search.trim().toLowerCase();

  let list = lots.filter((lot) => {
    if (filters.origin !== "All" && lot.origin !== filters.origin) return false;
    if (filters.processingMethod !== "All" && lot.processingMethod !== filters.processingMethod) {
      return false;
    }
    if (filters.grade !== "All" && lot.grade !== filters.grade) return false;

    if (!query) return true;

    const supplierName = getSupplierName(suppliers, lot.supplierId);
    return [lot.name, lot.origin, lot.grade, lot.processingMethod, supplierName, lot.cuppingNotes]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(query);
  });

  list = [...list].sort((a, b) => {
    switch (filters.sort) {
      case "price-asc":
        return (a.indicativePriceUsdPerKg ?? 999) - (b.indicativePriceUsdPerKg ?? 999);
      case "price-desc":
        return (b.indicativePriceUsdPerKg ?? 0) - (a.indicativePriceUsdPerKg ?? 0);
      case "quantity":
        return b.availableQuantityKg - a.availableQuantityKg;
      default:
        return Number(!!b.featured) - Number(!!a.featured) || a.name.localeCompare(b.name);
    }
  });

  return list;
}

export function activeFilterChips(filters: MarketplaceFilters) {
  const chips: { key: keyof MarketplaceFilters; label: string }[] = [];
  if (filters.search.trim()) {
    chips.push({ key: "search", label: `Search: “${filters.search.trim()}”` });
  }
  if (filters.origin !== "All") {
    chips.push({ key: "origin", label: filters.origin });
  }
  if (filters.processingMethod !== "All") {
    chips.push({ key: "processingMethod", label: filters.processingMethod });
  }
  if (filters.grade !== "All") {
    chips.push({ key: "grade", label: filters.grade });
  }
  if (filters.sort !== "featured") {
    const sortLabels: Record<string, string> = {
      "price-asc": "Price ↑",
      "price-desc": "Price ↓",
      quantity: "Quantity ↓",
    };
    chips.push({ key: "sort", label: sortLabels[filters.sort] ?? filters.sort });
  }
  return chips;
}
