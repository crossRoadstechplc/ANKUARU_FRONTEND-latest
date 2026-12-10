import { useState } from "react";

import type {
  AlertStatus,
  ListingAlert,
  ListingAlertInput,
} from "@/features/dashboard/api/alerts.api";
import { useAlertPreview } from "@/features/dashboard/hooks/use-listing-alerts";
import { useMarketOptions } from "@/features/dashboard/hooks/use-market-options";
import {
  COFFEE_ONLY_FILTERS,
  EMPTY_ALERT,
  numberOrNull,
  regionExtras,
  suggestedName,
  suggestionsFor,
  unitOf,
  type Tally,
  type UnitId,
} from "@/features/dashboard/lib/listing-alert-options";

type ListKey = "products" | "regions" | "processes" | "transaction_types" | "grades";
/** Number fields are kept as typed, so "1." or "" survive until saved. */
type Numbers = Record<"min_quantity" | "max_quantity" | "min_price" | "max_price", string>;

/** Converts an amount between quantity units, keeping the same amount of goods. */
function convertUnit(value: string, from: UnitId, to: UnitId) {
  const amount = numberOrNull(value);
  if (amount === null) return value;
  const quintals = amount / unitOf(from).perQuintal;
  return String(Number((quintals * unitOf(to).perQuintal).toFixed(4)));
}

/**
 * The alert being drafted: its choices, the payload it would save as, the first
 * problem on a step, and how many live listings match it now (asked of the server).
 */
export function useAlertDraft(alert: ListingAlert | null) {
  const market = useMarketOptions();
  const start = alert ?? EMPTY_ALERT;
  const [draft, setDraft] = useState<ListingAlertInput>(start);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState<UnitId>("quintal");
  const [numbers, setNumbers] = useState<Numbers>({
    min_quantity: start.min_quantity?.toString() ?? "",
    max_quantity: start.max_quantity?.toString() ?? "",
    min_price: start.min_price?.toString() ?? "",
    max_price: start.max_price?.toString() ?? "",
  });

  const coffeeOnly = draft.categories.length === 1 && draft.categories[0] === "coffee";
  const toQuintals = (value: string) => {
    const amount = numberOrNull(value);
    return amount === null ? null : Number((amount / unitOf(unit).perQuintal).toFixed(4));
  };
  const pricing =
    numberOrNull(numbers.min_price) !== null || numberOrNull(numbers.max_price) !== null;
  /** Everything the trader has chosen, as it would be saved. */
  const payload: ListingAlertInput = {
    ...draft,
    ...(coffeeOnly ? {} : COFFEE_ONLY_FILTERS),
    name: draft.name.trim() || suggestedName(draft),
    keyword: draft.keyword?.trim() || null,
    min_quantity: toQuintals(numbers.min_quantity),
    max_quantity: toQuintals(numbers.max_quantity),
    min_price: numberOrNull(numbers.min_price),
    max_price: numberOrNull(numbers.max_price),
    price_currency: pricing ? (draft.price_currency ?? "USD") : null,
  };
  // Checked by the server with the rules that send the notifications.
  const preview = useAlertPreview(payload);

  /** The first problem on a step, mirroring the API's rules. */
  const problemOn = (index: number): string => {
    const { min_quantity, max_quantity, min_price, max_price } = payload;
    if (
      index === 1 &&
      min_quantity !== null &&
      max_quantity !== null &&
      min_quantity > max_quantity
    )
      return "The minimum quantity is above the maximum.";
    if (index === 2 && min_price !== null && max_price !== null && min_price > max_price)
      return "The minimum price is above the maximum.";
    return "";
  };

  const set = <K extends keyof ListingAlertInput>(key: K, value: ListingAlertInput[K]) => {
    setError("");
    setDraft((current) => ({ ...current, [key]: value }));
  };
  const toggle = (key: ListKey) => (value: string) =>
    setDraft((current) => ({
      ...current,
      [key]: current[key].includes(value)
        ? current[key].filter((item) => item !== value)
        : [...current[key], value],
    }));
  const clear = (key: ListKey) => () => setDraft((current) => ({ ...current, [key]: [] }));
  const append = (key: "products" | "regions") => (value: string) =>
    setDraft((current) =>
      current[key].some((item) => item.toLowerCase() === value.toLowerCase())
        ? current
        : { ...current, [key]: [...current[key], value] },
    );
  /** At least one status stays chosen. */
  const toggleStatus = (status: AlertStatus) =>
    setDraft((current) => {
      const next = current.statuses.includes(status)
        ? current.statuses.filter((item) => item !== status)
        : [...current.statuses, status];
      return { ...current, statuses: next.length ? next : current.statuses };
    });

  /**
   * Changing categories reshapes the form: products and locations suggested only
   * by a category that is no longer chosen are dropped (typed-in ones stay), and
   * coffee-only filters are cleared unless Coffee is the only category.
   */
  const setCategories = (categories: string[]) =>
    setDraft((current) => {
      const names = (tallies: Map<string, Tally>, chosen: string[], extra: string[]) =>
        new Set(suggestionsFor(tallies, chosen, extra).map((option) => option.name));
      const prune = (selected: string[], tallies: Map<string, Tally>, region: boolean) => {
        const old = names(
          tallies,
          current.categories,
          region ? regionExtras(current.categories) : [],
        );
        const next = names(tallies, categories, region ? regionExtras(categories) : []);
        return selected.filter((item) => !old.has(item) || next.has(item));
      };
      const stillCoffeeOnly = categories.length === 1 && categories[0] === "coffee";
      return {
        ...current,
        categories,
        products: prune(current.products, market.products, false),
        regions: prune(current.regions, market.regions, true),
        ...(stillCoffeeOnly ? {} : COFFEE_ONLY_FILTERS),
      };
    });
  const toggleCategory = (id: string) =>
    setCategories(
      draft.categories.includes(id)
        ? draft.categories.filter((item) => item !== id)
        : [...draft.categories, id],
    );

  const changeUnit = (next: UnitId) => {
    setNumbers((current) => ({
      ...current,
      min_quantity: convertUnit(current.min_quantity, unit, next),
      max_quantity: convertUnit(current.max_quantity, unit, next),
    }));
    setUnit(next);
  };

  return {
    draft,
    market,
    payload,
    preview,
    error,
    setError,
    coffeeOnly,
    productOptions: suggestionsFor(market.products, draft.categories),
    regionOptions: suggestionsFor(market.regions, draft.categories, regionExtras(draft.categories)),
    numbers,
    setNumbers,
    unit,
    changeUnit,
    problemOn,
    set,
    toggle,
    clear,
    append,
    toggleStatus,
    setCategories,
    toggleCategory,
  };
}

export type AlertDraft = ReturnType<typeof useAlertDraft>;
