import { useMemo } from "react";

import type { DisplayRate, Names, PriceGroup, PriceUnit } from "@/features/prices/api/prices.api";
import {
  PRICE_CURRENCIES,
  type PriceCurrency,
} from "@/features/marketplace/stores/preferences-store";
import { dateFormat, numberFormat } from "@/shared/i18n/translate";
import type { Language, MessageKey } from "@/shared/i18n/use-language";

/** An item's or place's name in the interface language, English when there is none. */
export function localName(names: Names, language: Language) {
  const local =
    language === "am"
      ? names.name_am
      : language === "om"
        ? names.name_om
        : language === "ti"
          ? names.name_ti
          : null;
  return local || names.name;
}

export const groupKey = (group: PriceGroup) => `cprice.group.${group}` as MessageKey;
export const unitKey = (unit: PriceUnit) => `cprice.unit.${unit}` as MessageKey;

const shortDay = dateFormat({ day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
/** "2026-12-10" → "10 Dec 2026", in the interface language. */
export const formatDay = (day: string) => shortDay.format(new Date(`${day}T00:00:00Z`));

const formatters = new Map<string, ReturnType<typeof numberFormat>>();
function money(currency: string, digits: number) {
  const key = `${currency}:${digits}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = numberFormat({
      style: "currency",
      currency,
      currencyDisplay: "code",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    formatters.set(key, formatter);
  }
  return formatter;
}

/** A bare number for table cells: "145", "12.50", "1,900". */
const bare = numberFormat({ minimumFractionDigits: 0, maximumFractionDigits: 2 });
const bareWhole = numberFormat({ maximumFractionDigits: 0 });

/** Birr amounts always with cents; converted ones lose them above 1,000. */
export const formatEtb = (amount: number) => money("ETB", 2).format(amount);

/**
 * Prices are stored in birr; this shows them in the chosen currency. A currency
 * without a recent National Bank rate falls back to birr.
 */
export function useCurrency(rates: DisplayRate[] | undefined, chosen: PriceCurrency) {
  return useMemo(() => {
    const available = new Set(["ETB", ...(rates ?? []).map((rate) => rate.currency)]);
    const rate =
      chosen === "ETB" ? null : ((rates ?? []).find((item) => item.currency === chosen) ?? null);
    const currency: PriceCurrency = rate ? chosen : "ETB";
    const convert = (etb: number) => (rate ? etb / rate.rate : etb);
    const format = (etb: number) => {
      if (!rate) return formatEtb(etb);
      const value = convert(etb);
      return `≈ ${money(currency, value >= 1000 ? 0 : 2).format(value)}`;
    };
    /** The number alone, in the chosen currency, for a column headed with the currency code. */
    const amount = (etb: number) => {
      const value = convert(etb);
      const text = (value >= 1000 && rate ? bareWhole : bare).format(value);
      return rate ? `≈ ${text}` : text;
    };
    return {
      currency,
      rate,
      convert,
      format,
      amount,
      options: PRICE_CURRENCIES.map((code) => ({ code, available: available.has(code) })),
    };
  }, [rates, chosen]);
}

/** Percent change between two prices, or null when there is nothing to compare. */
export function percentChange(before: number | undefined, after: number | undefined) {
  if (!before || after === undefined) return null;
  return ((after - before) / before) * 100;
}
