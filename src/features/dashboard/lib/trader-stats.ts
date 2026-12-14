import { dateFormat } from "@/shared/i18n/translate";

/**
 * Figures for the trader overview, worked out from the listings and inquiries
 * the workspace has already loaded. All periods end today, in local time.
 */

export type RangeDays = 7 | 30 | 90;

export type DayPoint = { date: string; label: string; value: number };

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(time: number) {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

const dayLabel = dateFormat({ day: "numeric", month: "short" });

/**
 * One point per day for the last `days` days (today included), counting the
 * timestamps that fall on each day.
 */
export function dailySeries(timestamps: string[], days: RangeDays, now = Date.now()): DayPoint[] {
  const first = startOfDay(now) - (days - 1) * DAY;
  const counts = new Array<number>(days).fill(0);
  for (const stamp of timestamps) {
    const time = new Date(stamp).getTime();
    if (Number.isNaN(time) || time < first) continue;
    const index = Math.floor((startOfDay(time) - first) / DAY);
    if (index >= 0 && index < days) counts[index] = (counts[index] ?? 0) + 1;
  }
  return counts.map((value, index) => {
    const date = new Date(first + index * DAY);
    return { date: date.toISOString(), label: dayLabel.format(date), value };
  });
}

/** How many timestamps fall in this period and in the one just before it. */
export function periodTotals(timestamps: string[], days: RangeDays, now = Date.now()) {
  const start = startOfDay(now) - (days - 1) * DAY;
  const previousStart = start - days * DAY;
  let current = 0;
  let previous = 0;
  for (const stamp of timestamps) {
    const time = new Date(stamp).getTime();
    if (time >= start) current += 1;
    else if (time >= previousStart) previous += 1;
  }
  return { current, previous, change: percentChange(current, previous) };
}

/** Whole-number % change, or null when the earlier period had nothing to compare. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}
