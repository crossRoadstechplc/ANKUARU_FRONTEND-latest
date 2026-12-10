import type { ListingAlertInput, SellerVerification } from "@/features/dashboard/api/alerts.api";
import {
  ALL_PRODUCTS,
  bilingual,
  CATEGORIES,
  COFFEE_REGIONS,
} from "@/features/marketplace/data/commodity-taxonomy";

/** Option lists, labels and helpers shared by the listing-alert pages. */
export const EMPTY_ALERT: ListingAlertInput = {
  name: "",
  enabled: true,
  intent: null,
  categories: [],
  products: [],
  keyword: null,
  regions: [],
  processes: [],
  transaction_types: [],
  grades: [],
  statuses: ["Active"],
  min_quantity: null,
  max_quantity: null,
  price_currency: null,
  min_price: null,
  max_price: null,
  seller_verification: "any",
};

const KNOWN_REGIONS = COFFEE_REGIONS.map((region) => region.name);
export const SELLERS: { id: SellerVerification; label: string }[] = [
  { id: "any", label: "Any trader" },
  { id: "verified", label: "Verified only" },
  { id: "unverified", label: "Unverified only" },
];

/** The form's steps, in order. */
export const ALERT_STEPS = ["Type", "Product", "Details", "Review"] as const;

/** Short labels for every filter the alert sets. */
export function describe(alert: ListingAlertInput): string[] {
  const parts: string[] = [];
  if (alert.intent) parts.push(alert.intent === "sell" ? "Selling" : "Buying");
  const categories = alert.categories.map(
    (id) => CATEGORIES.find((category) => category.id === id)?.name ?? id,
  );
  parts.push(...categories, ...alert.products);
  if (alert.keyword) parts.push(`"${alert.keyword}"`);
  parts.push(...alert.regions, ...alert.processes, ...alert.transaction_types);
  if (alert.grades.length) parts.push(`Grade ${alert.grades.join(", ")}`);
  const range = (min: number | null, max: number | null, unit: string) =>
    min !== null && max !== null
      ? `${min}–${max} ${unit}`
      : min !== null
        ? `≥ ${min} ${unit}`
        : max !== null
          ? `≤ ${max} ${unit}`
          : null;
  const quantity = range(alert.min_quantity, alert.max_quantity, "qtl");
  if (quantity) parts.push(quantity);
  const price = range(alert.min_price, alert.max_price, alert.price_currency ?? "");
  if (price) parts.push(price);
  if (alert.seller_verification !== "any")
    parts.push(
      alert.seller_verification === "verified" ? "Verified sellers" : "Unverified sellers",
    );
  if (alert.statuses.includes("Closing Soon"))
    parts.push(alert.statuses.length === 2 ? "New + closing soon" : "Closing soon only");
  return parts.length ? parts : ["Every new listing"];
}

export const numberOrNull = (value: string) => (value.trim() === "" ? null : Number(value));
/** "Sesame Seed / ሰሊጥ" → "Sesame Seed"; alerts match on the English part. */
const english = (value: string) => value.split(" / ")[0]!.trim();
/** A stored value for people: option IDs from the posting form become their names. */
export const readable = (value: string) => {
  const known = COFFEE_REGIONS.find((region) => region.id === value);
  if (known) return known.name;
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)
    ? value.replace(
        /(^|-)([a-z])/g,
        (_, dash: string, letter: string) => `${dash ? " " : ""}${letter.toUpperCase()}`,
      )
    : english(value);
};
export const COFFEE_ONLY_FILTERS = { grades: [], processes: [], transaction_types: [] };
const COFFEE_REGION_NAMES = KNOWN_REGIONS.filter((name) => name !== "Any Region");
export const categoryName = (id: string) =>
  CATEGORIES.find((category) => category.id === id)?.name ?? id;

/** Quantities are stored in quintals; people may think in tonnes or kilograms. */
export const UNITS = [
  { id: "quintal", label: "quintals", perQuintal: 1 },
  { id: "mt", label: "tonnes (MT)", perQuintal: 0.1 },
  { id: "kg", label: "kg", perQuintal: 100 },
] as const;
export type UnitId = (typeof UNITS)[number]["id"];
export const unitOf = (id: UnitId) => UNITS.find((unit) => unit.id === id)!;

export type Tally = Map<string, number>;

/** Suggested names for the chosen categories (all categories when none is chosen), most listed first. */
export function suggestionsFor(
  tallies: Map<string, Tally>,
  categories: string[],
  extra: string[] = [],
): { name: string; count: number }[] {
  const merged = new Map<string, number>(extra.map((name) => [name, 0]));
  for (const [category, tally] of tallies) {
    if (categories.length && !categories.includes(category)) continue;
    for (const [name, count] of tally) merged.set(name, (merged.get(name) ?? 0) + count);
  }
  return [...merged]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function regionExtras(categories: string[]) {
  return categories.includes("coffee") ? COFFEE_REGION_NAMES : [];
}

/** A readable name from the choices, used when the trader leaves the name blank. */
export function suggestedName(alert: ListingAlertInput): string {
  const what = alert.products.length
    ? alert.products.slice(0, 2).join(" & ")
    : alert.categories.length
      ? alert.categories.slice(0, 2).map(categoryName).join(" & ")
      : "All listings";
  const where = alert.regions.length ? ` · ${alert.regions.slice(0, 2).join(", ")}` : "";
  const side = alert.intent === "sell" ? " (offers)" : alert.intent === "buy" ? " (requests)" : "";
  return `${what}${where}${side}`.slice(0, 80);
}

export const productLabel = (name: string) => {
  const product = ALL_PRODUCTS.find((item) => item.name === name);
  return product?.nameAm ? bilingual(product.name, product.nameAm) : name;
};

/** Suggestions as options, keeping anything already chosen visible even if no longer suggested. */
export function withSelected(options: { name: string; count: number }[], selected: string[]) {
  const names = new Set(options.map((option) => option.name));
  return [
    ...options.map((option) => ({ id: option.name, label: option.name, count: option.count })),
    ...selected.filter((name) => !names.has(name)).map((name) => ({ id: name, label: name })),
  ];
}
