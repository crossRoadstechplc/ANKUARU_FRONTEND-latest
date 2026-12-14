import type { BankForexDay } from "@/features/marketplace/api/forex.api";
import { numberFormat } from "@/shared/i18n/translate";

export type Side = "buying" | "selling";
export type RatePoint = { date: string; buying: number | null; selling: number | null };

const DAY_MS = 86_400_000;

/** "2026-11-19" moved by `delta` calendar days, as a key again. */
function shiftKey(key: string, delta: number) {
  return new Date(new Date(`${key}T00:00:00Z`).getTime() + delta * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** One bank's rates on each day it published, oldest first. */
export function bankSeries(days: BankForexDay[], bank: string): RatePoint[] {
  return days.flatMap((day): RatePoint[] => {
    const rate = day.rates.find((r) => r.bank === bank);
    return rate && (rate.buying !== null || rate.selling !== null)
      ? [{ date: day.date, buying: rate.buying, selling: rate.selling }]
      : [];
  });
}

/**
 * One side's figures, as on a market quote page: the latest rate, the one before,
 * the change over a day, a month and a year (as fractions), and the highest and
 * lowest on record. Null when the bank never quoted that side.
 */
export function sideStats(series: RatePoint[], side: Side) {
  const known = series.filter((p) => p[side] !== null) as (RatePoint & Record<Side, number>)[];
  const last = known.at(-1);
  if (!last) return null;
  const previous = known.at(-2);
  /** The rate on the last day on or before `days` days ago, or null when the history is shorter. */
  const since = (days: number) => {
    const cutoff = shiftKey(last.date, -days);
    for (let index = known.length - 1; index >= 0; index--) {
      const point = known[index]!;
      if (point.date <= cutoff)
        return point[side] ? (last[side] - point[side]) / point[side] : null;
    }
    return null;
  };
  let high = known[0]!;
  let low = known[0]!;
  for (const point of known) {
    if (point[side] > high[side]) high = point;
    if (point[side] < low[side]) low = point;
  }
  return {
    date: last.date,
    actual: last[side],
    previous: previous?.[side] ?? null,
    change: previous ? last[side] - previous[side] : null,
    day: previous?.[side] ? (last[side] - previous[side]) / previous[side] : null,
    month: since(30),
    year: since(365),
    high: { value: high[side], date: high.date },
    low: { value: low[side], date: low.date },
  };
}

const percent = numberFormat({
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});

/** "+1.25%", "−0.40%", or "—" when unknown. */
export const formatPct = (value: number | null | undefined) =>
  value === null || value === undefined ? "—" : percent.format(value).replace("-", "−");

/** Green for a rise, red for a fall, muted for flat or unknown. */
export function moveTone(value: number | null | undefined) {
  if (value === null || value === undefined || Math.abs(value) < 0.00005) return "text-t-muted";
  return value > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400";
}
