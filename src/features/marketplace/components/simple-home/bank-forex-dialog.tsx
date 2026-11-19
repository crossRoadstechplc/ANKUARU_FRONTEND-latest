import { useQuery } from "@tanstack/react-query";
import { TrendingDown, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";

import { fetchBankForexHistory, type BankForexDay } from "@/features/marketplace/api/forex.api";
import {
  BankLogo,
  formatRate,
} from "@/features/marketplace/components/simple-home/home-bank-forex";
import { queryKeys } from "@/shared/api/query-keys";
import { Calendar } from "@/shared/components/ui/calendar";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/shared/components/ui/chart";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";

/*
 * Series colours, checked with the dataviz palette validator (light surface): blue for
 * buying, the brand orange for selling. The brand green failed red-green separation
 * against the orange, so buying takes blue.
 */
const BUYING = "#2a62c9";
const SELLING = "#e85e00";

const chartConfig = {
  buying: { label: "Buying", color: BUYING },
  selling: { label: "Selling", color: SELLING },
} satisfies ChartConfig;

const RANGES = [
  { days: 7, label: "7D" },
  { days: 30, label: "30D" },
  { days: 90, label: "90D" },
  { days: 365, label: "1Y" },
] as const;

type Side = "buying" | "selling";
type Point = { date: string; buying: number | null; selling: number | null };

const shortDate = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const longDate = new Intl.DateTimeFormat("en", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const percent = new Intl.NumberFormat("en", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});

const DAY_MS = 86_400_000;

/** "2026-11-19" as a UTC date, so formatting never shifts it by a time zone. */
const fromKey = (key: string) => new Date(`${key}T00:00:00Z`);
/** The calendar's (local) date as a "2026-11-19" key. */
const toKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
/** A "2026-11-19" key as a local date, for the calendar. */
const toLocalDate = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
};

/** Change, high and low of one side across the chosen days. */
function rangeStats(points: Point[], side: Side) {
  const known = points.filter((p) => p[side] !== null) as (Point & Record<Side, number>)[];
  const first = known[0];
  const last = known.at(-1);
  if (!first || !last) return null;
  let high = first[side];
  let low = first[side];
  for (const p of known) {
    high = Math.max(high, p[side]);
    low = Math.min(low, p[side]);
  }
  return {
    change: last[side] - first[side],
    changePct: first[side] ? (last[side] - first[side]) / first[side] : 0,
    high,
    low,
  };
}

/** One bank's USD/ETB rates: today, the trend over a chosen range, and any calendar day. */
export function BankForexDialog({ bank, onClose }: { bank: string | null; onClose: () => void }) {
  const open = bank !== null;
  const history = useQuery({
    queryKey: queryKeys.bankForexHistory,
    queryFn: () => fetchBankForexHistory(365),
    enabled: open,
    staleTime: 10 * 60_000,
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      {/* The dialog renders outside the page, so it carries the theme class itself. */}
      <DialogContent className="theme-digital max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-3xl gap-0 overflow-y-auto rounded-2xl border-t-border bg-t-surface p-5 font-sans text-t-ink sm:p-7">
        {bank && (
          <>
            <DialogHeader className="flex-row items-center gap-3 space-y-0 pr-8 text-left">
              <BankLogo bank={bank} className="h-11 w-11" />
              <div className="min-w-0">
                <DialogTitle className="truncate font-display text-xl font-semibold text-t-ink">
                  {bank}
                </DialogTitle>
                <DialogDescription className="text-sm text-t-muted">
                  Birr per 1 US dollar
                </DialogDescription>
              </div>
            </DialogHeader>

            {history.isPending ? (
              <div role="status" aria-label="Loading rate history" className="mt-6 space-y-4">
                <div className="h-16 animate-pulse rounded-xl bg-t-soft" />
                <div className="h-64 animate-pulse rounded-xl bg-t-soft" />
              </div>
            ) : history.isError ? (
              <p role="alert" className="py-10 text-center text-sm text-t-muted">
                Rate history could not be loaded.{" "}
                <button
                  type="button"
                  onClick={() => void history.refetch()}
                  className="font-semibold text-t-primary hover:underline"
                >
                  Try again
                </button>
              </p>
            ) : (
              <BankHistory key={bank} bank={bank} days={history.data} />
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function BankHistory({ bank, days: allDays }: { bank: string; days: BankForexDay[] }) {
  /** This bank's rates on each day it published, oldest first. */
  const days = useMemo(
    () =>
      allDays.flatMap((day): Point[] => {
        const rate = day.rates.find((r) => r.bank === bank);
        return rate && (rate.buying !== null || rate.selling !== null)
          ? [{ date: day.date, buying: rate.buying, selling: rate.selling }]
          : [];
      }),
    [allDays, bank],
  );
  const byDate = useMemo(() => new Map(days.map((day, index) => [day.date, index])), [days]);
  const today = days.at(-1);
  const [range, setRange] = useState<number>(30);
  const [selected, setSelected] = useState<string | undefined>(today?.date);

  // Offer a range only when the history reaches past the one before it.
  const first = days[0];
  const span =
    first && today
      ? (fromKey(today.date).getTime() - fromKey(first.date).getTime()) / DAY_MS + 1
      : 0;
  const ranges = RANGES.filter((_, index) => index === 0 || span > RANGES[index - 1]!.days);
  const shownRange = ranges.some((r) => r.days === range) ? range : (ranges.at(-1)?.days ?? 7);

  const points = useMemo(() => {
    if (!today) return [];
    const cutoff = fromKey(today.date).getTime() - (shownRange - 1) * DAY_MS;
    return days.filter((day) => fromKey(day.date).getTime() >= cutoff);
  }, [days, today, shownRange]);

  if (!today) {
    return (
      <p className="py-10 text-center text-sm text-t-muted">
        No rate history has been published for this bank yet.
      </p>
    );
  }

  const before = days.at(-2);
  const selectedIndex = selected !== undefined ? byDate.get(selected) : undefined;
  const selectedDay = selectedIndex !== undefined ? days[selectedIndex] : undefined;
  const selectedBefore = selectedIndex ? days[selectedIndex - 1] : undefined;
  const spread =
    today.buying !== null && today.selling !== null ? today.selling - today.buying : null;

  return (
    <div className="mt-6 space-y-8">
      {/* Today. */}
      <section aria-label="Latest rates">
        <p className="text-xs text-t-muted">Latest · {longDate.format(fromKey(today.date))}</p>
        <dl className="mt-2 grid grid-cols-3 divide-x divide-t-border">
          <Figure
            label="Buying"
            color={BUYING}
            value={today.buying}
            previous={before?.buying ?? null}
          />
          <Figure
            label="Selling"
            color={SELLING}
            value={today.selling}
            previous={before?.selling ?? null}
            className="pl-4 sm:pl-6"
          />
          <div className="pl-4 sm:pl-6">
            <dt className="text-xs font-medium text-t-muted">Spread</dt>
            <dd className="mt-0.5 font-display text-2xl font-semibold tabular-nums">
              {formatRate(spread)}
            </dd>
          </div>
        </dl>
      </section>

      {/* The trend. */}
      <section aria-labelledby="forex-trend-heading">
        <div className="flex items-center justify-between gap-3">
          <h3 id="forex-trend-heading" className="text-sm font-semibold text-t-ink">
            Trend
          </h3>
          <div role="group" aria-label="Date range" className="flex gap-1">
            {ranges.map((r) => (
              <button
                key={r.days}
                type="button"
                aria-pressed={shownRange === r.days}
                onClick={() => setRange(r.days)}
                className={cn(
                  "h-8 rounded-full px-3 text-xs font-semibold transition-colors",
                  shownRange === r.days ? "bg-t-ink text-white" : "text-t-muted hover:bg-t-soft",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <ChartContainer
          config={chartConfig}
          className="mt-3 aspect-auto h-60 w-full sm:h-64 [&_.recharts-cartesian-axis-tick_text]:fill-[var(--t-muted)]"
        >
          <LineChart
            data={points}
            margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
            onClick={(state) => {
              const date = (state as { activeLabel?: string } | null)?.activeLabel;
              if (date) setSelected(date);
            }}
          >
            <CartesianGrid vertical={false} stroke="var(--t-border)" strokeOpacity={0.7} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              minTickGap={32}
              tickFormatter={(key: string) => shortDate.format(fromKey(key))}
            />
            <YAxis
              width={52}
              tickLine={false}
              axisLine={false}
              domain={["auto", "auto"]}
              tickFormatter={(value: number) => formatRate(value)}
            />
            <ChartTooltip
              cursor={{ stroke: "var(--t-muted)", strokeDasharray: "3 3" }}
              content={<ChartTip />}
            />
            {selected && points.some((p) => p.date === selected) && (
              <ReferenceLine x={selected} stroke="var(--t-ink)" strokeOpacity={0.25} />
            )}
            {(["buying", "selling"] as const).map((side) => {
              const color = side === "buying" ? BUYING : SELLING;
              return (
                <Line
                  key={side}
                  dataKey={side}
                  stroke={color}
                  strokeWidth={2}
                  dot={points.length <= 10 ? { r: 3, fill: color, strokeWidth: 0 } : false}
                  activeDot={{ r: 5, stroke: "var(--t-surface)", strokeWidth: 2 }}
                  connectNulls
                />
              );
            })}
          </LineChart>
        </ChartContainer>

        {/* The legend, carrying each side's change, high and low for the range. */}
        <div className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <RangeLine label="Buying" color={BUYING} stats={rangeStats(points, "buying")} />
          <RangeLine label="Selling" color={SELLING} stats={rangeStats(points, "selling")} />
        </div>
      </section>

      {/* Any calendar day. */}
      <section aria-labelledby="forex-day-heading">
        <h3 id="forex-day-heading" className="text-sm font-semibold text-t-ink">
          Rates by date
        </h3>
        <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-8">
          <Calendar
            mode="single"
            selected={selected ? toLocalDate(selected) : undefined}
            onSelect={(date) => {
              if (date) setSelected(toKey(date));
            }}
            {...(selected && { defaultMonth: toLocalDate(selected) })}
            {...(first && { startMonth: toLocalDate(first.date) })}
            endMonth={toLocalDate(today.date)}
            disabled={(date) => !byDate.has(toKey(date))}
            className="self-center bg-transparent p-0 sm:self-start"
          />
          <div className="min-w-0 flex-1 sm:pt-1">
            {selectedDay ? (
              <>
                <p className="font-display text-lg font-semibold text-t-ink">
                  {longDate.format(fromKey(selectedDay.date))}
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-4">
                  <Figure
                    label="Buying"
                    color={BUYING}
                    value={selectedDay.buying}
                    previous={selectedBefore?.buying ?? null}
                  />
                  <Figure
                    label="Selling"
                    color={SELLING}
                    value={selectedDay.selling}
                    previous={selectedBefore?.selling ?? null}
                  />
                </dl>
                {selectedBefore && (
                  <p className="mt-3 text-xs text-t-muted">
                    Change since {shortDate.format(fromKey(selectedBefore.date))}
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-t-muted">Pick a day to see its rates.</p>
            )}
          </div>
        </div>
      </section>

      {/* The same data as a table, newest first, with each day's change. */}
      <section aria-labelledby="forex-table-heading">
        <h3 id="forex-table-heading" className="text-sm font-semibold text-t-ink">
          Daily rates <span className="font-normal text-t-muted">({points.length} days)</span>
        </h3>
        <div className="mt-2 max-h-80 overflow-y-auto rounded-xl border border-t-border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-t-bg text-xs text-t-muted">
              <tr>
                <th scope="col" className="px-3 py-2 text-left font-medium">
                  Date
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Buying
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Selling
                </th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {[...points].reverse().map((p, index, rows) => {
                // The row below is the day before (the table runs newest first).
                const prior = rows[index + 1];
                return (
                  <tr
                    key={p.date}
                    onClick={() => setSelected(p.date)}
                    className={cn(
                      "cursor-pointer border-t border-t-border/60 hover:bg-t-soft/50",
                      p.date === selected && "bg-t-soft/70",
                    )}
                  >
                    <td className="px-3 py-2 text-left">{longDate.format(fromKey(p.date))}</td>
                    {(["buying", "selling"] as const).map((side) => {
                      const value = p[side];
                      const before = prior?.[side] ?? null;
                      return (
                        <td key={side} className="px-3 py-2 text-right">
                          <span className="font-medium text-t-ink">{formatRate(value)}</span>
                          <span className="ml-2 inline-block min-w-14 text-right">
                            <Change
                              value={value !== null && before !== null ? value - before : null}
                            />
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/** A rate with its colour key and the change from the previous published day. */
function Figure({
  label,
  color,
  value,
  previous,
  className,
}: {
  label: string;
  color: string;
  value: number | null;
  previous: number | null;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="flex items-center gap-1.5 text-xs font-medium text-t-muted">
        <span className="h-2 w-2 rounded-full" style={{ background: color }} aria-hidden />
        {label}
      </dt>
      <dd className="mt-0.5 font-display text-2xl font-semibold tabular-nums text-t-ink">
        {formatRate(value)}
      </dd>
      <dd>
        <Change value={value !== null && previous !== null ? value - previous : null} />
      </dd>
    </div>
  );
}

function Change({ value }: { value: number | null }) {
  if (value === null) return null;
  const flat = Math.abs(value) < 0.005;
  const up = value > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs font-semibold tabular-nums",
        flat ? "text-t-muted" : up ? "text-emerald-700" : "text-rose-700",
      )}
    >
      {!flat && <Icon className="h-3.5 w-3.5" aria-hidden />}
      <span className="sr-only">{flat ? "Unchanged" : up ? "Up" : "Down"} </span>
      {flat ? "No change" : `${up ? "+" : "−"}${formatRate(Math.abs(value))}`}
    </span>
  );
}

/** "— Buying  +1.20 (+0.9%) · High 132.40 · Low 130.10" for the chosen range. */
function RangeLine({
  label,
  color,
  stats,
}: {
  label: string;
  color: string;
  stats: ReturnType<typeof rangeStats>;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
      <span className="inline-flex items-center gap-1.5 font-medium text-t-ink">
        <span className="h-0.5 w-4 rounded-full" style={{ background: color }} aria-hidden />
        {label}
      </span>
      {stats ? (
        <>
          <Change value={stats.change} />
          <span className="text-xs text-t-muted">({percent.format(stats.changePct)})</span>
          <span className="text-xs text-t-muted">
            · High{" "}
            <span className="font-semibold tabular-nums text-t-ink">{formatRate(stats.high)}</span>
            {" · "}Low{" "}
            <span className="font-semibold tabular-nums text-t-ink">{formatRate(stats.low)}</span>
          </span>
        </>
      ) : (
        <span className="text-xs text-t-muted">No rates</span>
      )}
    </div>
  );
}

function ChartTip({ active, payload }: { active?: boolean; payload?: { payload?: Point }[] }) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="min-w-40 rounded-lg border border-t-border bg-t-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-t-ink">{longDate.format(fromKey(point.date))}</p>
      {(["buying", "selling"] as const).map((side) => (
        <div key={side} className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-t-muted">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: side === "buying" ? BUYING : SELLING }}
              aria-hidden
            />
            {side === "buying" ? "Buying" : "Selling"}
          </span>
          <span className="font-semibold tabular-nums text-t-ink">{formatRate(point[side])}</span>
        </div>
      ))}
    </div>
  );
}
