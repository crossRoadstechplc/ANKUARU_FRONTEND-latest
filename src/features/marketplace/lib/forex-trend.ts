const DAY_MS = 86_400_000;

export const FOREX_RANGES = [
  { days: 7, label: "forex.range7d" },
  { days: 30, label: "forex.range30d" },
  { days: 90, label: "forex.range90d" },
  { days: 365, label: "forex.range1y" },
  { days: Infinity, label: "common.all" },
] as const;

export const forexTimestamp = (date: string) => Date.parse(`${date}T00:00:00Z`);

/** Trailing calendar days, inclusive of the latest published day; 1Y uses a calendar year. */
export function forexTrend<T extends { date: string }>(series: T[], range: number) {
  const sorted = [...series].sort((a, b) => a.date.localeCompare(b.date));
  const last = sorted.at(-1);
  if (!last) return null;

  const end = forexTimestamp(last.date);
  let start = range === Infinity ? forexTimestamp(sorted[0]!.date) : end - (range - 1) * DAY_MS;
  if (range === 365) {
    const date = new Date(end);
    const year = date.getUTCFullYear() - 1;
    const month = date.getUTCMonth();
    const day = Math.min(date.getUTCDate(), new Date(Date.UTC(year, month + 1, 0)).getUTCDate());
    start = Date.UTC(year, month, day) + DAY_MS;
  }

  const stamped = sorted.map((point) => ({ ...point, timestamp: forexTimestamp(point.date) }));
  const points = stamped.filter((point) => point.timestamp >= start && point.timestamp <= end);
  // Rates stay in effect until the bank publishes new ones, so when nothing was
  // published on the period's first day, the line starts there at the last rate
  // before it (still labelled with its own date) instead of partway across.
  const carried = stamped.filter((point) => point.timestamp < start).at(-1);
  if (carried && (points[0]?.timestamp ?? Infinity) > start) {
    points.unshift({ ...carried, timestamp: start });
  }
  const ticks: number[] = [];
  if (range >= 365 && end - start > 90 * DAY_MS) {
    const first = new Date(start);
    const cursor = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1));
    if (cursor.getTime() < start) cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    while (cursor.getTime() <= end) {
      ticks.push(cursor.getTime());
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
  } else {
    const span = (end - start) / DAY_MS + 1;
    const step = span <= 7 ? 1 : span <= 30 ? 7 : 14;
    for (let tick = start; tick <= end; tick += step * DAY_MS) ticks.push(tick);
  }

  return { points, start, end, ticks };
}

/**
 * One point per week (weeks counted from `start`) or calendar month from
 * `start` to `end`, so long periods stay readable as bars. Each period shows its
 * last published rate, keeping that day's date; a period with nothing published
 * repeats the rate still in effect. Each point sits at its period's start.
 */
export function forexBuckets<T extends { timestamp: number }>(
  points: T[],
  start: number,
  end: number,
  unit: "week" | "month",
): T[] {
  const periods: number[] = [];
  if (unit === "week") {
    for (let at = start; at <= end; at += 7 * DAY_MS) periods.push(at);
  } else {
    const first = new Date(start);
    const cursor = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1));
    periods.push(start);
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    for (; cursor.getTime() <= end; cursor.setUTCMonth(cursor.getUTCMonth() + 1)) {
      periods.push(cursor.getTime());
    }
  }

  const buckets: T[] = [];
  let index = 0;
  let latest: T | undefined;
  periods.forEach((at, i) => {
    const next = periods[i + 1] ?? Infinity;
    // Points arrive oldest first; the last one before the next period is this one's close.
    while (index < points.length && points[index]!.timestamp < next) latest = points[index++];
    if (latest) buckets.push({ ...latest, timestamp: at });
  });
  return buckets;
}
