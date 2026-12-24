import type { PriceUnit } from "@/features/admin/api/consumer-prices.api";

const birr = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const etb = (amount: number) => `ETB ${birr.format(amount)}`;

export const UNIT_LABELS: Record<PriceUnit, string> = {
  litre: "litre",
  kg: "kg",
  quintal: "quintal",
  piece: "piece",
  dozen: "dozen",
  month: "month",
  trip: "trip",
  kwh: "kWh",
  cylinder: "cylinder",
  pack: "pack",
  bottle: "bottle",
  cup: "cup",
  pair: "pair",
  sack: "sack",
  bundle: "bundle",
  gb: "GB",
  minute: "minute",
  km: "km",
  m3: "m³",
  visit: "visit",
  gram: "gram",
};

/** Today in Addis Ababa ("2026-12-24"), the day prices are dated by. */
export function addisToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** A typed price: null when empty, "invalid" unless it is above 0 with at most 2 decimals. */
export function parseMoney(text: string): number | null | "invalid" {
  const value = text.trim().replaceAll(",", "");
  if (!value) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return "invalid";
  const amount = Number(value);
  return amount > 0 && amount <= 1_000_000_000 ? amount : "invalid";
}

/** Percent change from `before` to `after`, or null when there is nothing to compare. */
export function percentChange(before: number | null | undefined, after: number | null) {
  if (!before || after === null) return null;
  return ((after - before) / before) * 100;
}

/** A jump this large (either way) is highlighted in the grid, to catch typing mistakes. */
export const BIG_CHANGE = 25;

export const isHttps = (url: string) => /^https:\/\/\S+\.\S+/.test(url.trim());
