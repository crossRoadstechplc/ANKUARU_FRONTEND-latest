import type { ListingAlertInput, SellerVerification } from "@/features/dashboard/api/alerts.api";
import {
  ALL_PRODUCTS,
  CATEGORIES,
  COFFEE_PROCESSES,
  COFFEE_REGIONS,
  COFFEE_TRANSACTIONS,
  localName,
} from "@/features/marketplace/data/commodity-taxonomy";
import { formatNumber, translate } from "@/shared/i18n/translate";
import type { MessageKey } from "@/shared/i18n/use-language";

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
export const SELLERS: { id: SellerVerification; label: MessageKey }[] = [
  { id: "any", label: "al.seller.any" },
  { id: "verified", label: "al.seller.verified" },
  { id: "unverified", label: "al.seller.unverified" },
];

/** The form's steps, in order. */
export const ALERT_STEPS = ["Type", "Product", "Details", "Review"] as const;

/** Short labels for every filter the alert sets. */
export function describe(alert: ListingAlertInput): string[] {
  const parts: string[] = [];
  if (alert.intent) parts.push(translate(alert.intent === "sell" ? "al.selling" : "al.buying"));
  const categories = alert.categories.map(categoryName);
  parts.push(...categories, ...alert.products.map(valueLabel));
  if (alert.keyword) parts.push(`"${alert.keyword}"`);
  parts.push(
    ...alert.regions.map(valueLabel),
    ...alert.processes.map(valueLabel),
    ...alert.transaction_types.map(valueLabel),
  );
  if (alert.grades.length) parts.push(translate("al.gradeList", { grades: alert.grades.join(", ") }));
  const range = (min: number | null, max: number | null, unit: string) =>
    min !== null && max !== null
      ? `${formatNumber(min)}–${formatNumber(max)} ${unit}`
      : min !== null
        ? `≥ ${formatNumber(min)} ${unit}`
        : max !== null
          ? `≤ ${formatNumber(max)} ${unit}`
          : null;
  const quantity = range(alert.min_quantity, alert.max_quantity, translate("al.unitQtl"));
  if (quantity) parts.push(quantity);
  const price = range(alert.min_price, alert.max_price, alert.price_currency ?? "");
  if (price) parts.push(price);
  if (alert.seller_verification !== "any")
    parts.push(
      translate(
        alert.seller_verification === "verified" ? "al.verifiedSellers" : "al.unverifiedSellers",
      ),
    );
  if (alert.statuses.includes("Closing Soon"))
    parts.push(translate(alert.statuses.length === 2 ? "al.newAndClosing" : "al.closingOnly"));
  return parts.length ? parts : [translate("al.everyListing")];
}

export const numberOrNull = (value: string) => (value.trim() === "" ? null : Number(value));
/** "Sesame Seed / ሰሊጥ" → "Sesame Seed"; alerts match on the English part. */
const english = (value: string) => value.split(" / ")[0]!.trim();
/** A stored value for people: option IDs from the posting form become their names. */
export const readable = (value: string) => {
  const known = COFFEE_REGIONS.find((region) => region.id === value);
  if (known) return translate(known.key);
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)
    ? value.replace(
        /(^|-)([a-z])/g,
        (_, dash: string, letter: string) => `${dash ? " " : ""}${letter.toUpperCase()}`,
      )
    : english(value);
};
export const COFFEE_ONLY_FILTERS = { grades: [], processes: [], transaction_types: [] };
const COFFEE_REGION_NAMES = KNOWN_REGIONS.filter((name) => name !== "Any Region");
export const categoryName = (id: string) => {
  const category = CATEGORIES.find((item) => item.id === id);
  return category ? localName(category) : id;
};

/** A stored English name (product, region, process, trade type) in the interface language. */
export function valueLabel(value: string): string {
  const region = COFFEE_REGIONS.find((item) => item.name === value || item.id === value);
  if (region) return translate(region.key);
  const known =
    ALL_PRODUCTS.find((item) => item.name === value) ??
    COFFEE_PROCESSES.find((item) => item.name === value) ??
    COFFEE_TRANSACTIONS.find((item) => item.name === value);
  return known ? localName(known) : value;
}

/** Quantities are stored in quintals; people may think in tonnes or kilograms. */
export const UNITS = [
  { id: "quintal", label: "al.unit.quintal", perQuintal: 1 },
  { id: "mt", label: "al.unit.mt", perQuintal: 0.1 },
  { id: "kg", label: "al.unit.kg", perQuintal: 100 },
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
    ? alert.products.slice(0, 2).map(valueLabel).join(" & ")
    : alert.categories.length
      ? alert.categories.slice(0, 2).map(categoryName).join(" & ")
      : translate("al.allListings");
  const where = alert.regions.length
    ? ` · ${alert.regions.slice(0, 2).map(valueLabel).join(", ")}`
    : "";
  const side =
    alert.intent === "sell"
      ? translate("al.offers")
      : alert.intent === "buy"
        ? translate("al.requests")
        : "";
  return `${what}${where}${side}`.slice(0, 80);
}

export const productLabel = valueLabel;

/** Suggestions as options, keeping anything already chosen visible even if no longer suggested. */
export function withSelected(options: { name: string; count: number }[], selected: string[]) {
  const names = new Set(options.map((option) => option.name));
  return [
    ...options.map((option) => ({ id: option.name, label: option.name, count: option.count })),
    ...selected.filter((name) => !names.has(name)).map((name) => ({ id: name, label: name })),
  ];
}
