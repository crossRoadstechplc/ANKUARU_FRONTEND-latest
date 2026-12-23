import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";

import { SignInLink } from "@/features/auth/components/sign-in-link";
import {
  ArrowRight,
  CalendarDays,
  ChartArea,
  ChartColumn,
  ChartLine,
  ChevronDown,
  Search,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";

import { useSession } from "@/features/auth/hooks/use-session";
import { openSignIn } from "@/features/auth/stores/sign-in-modal-store";
import {
  fetchBankForex,
  fetchBankForexHistory,
  type BankForex,
  type BankForexDay,
  type BankForexRate,
} from "@/features/marketplace/api/forex.api";
import {
  BankLogo,
  average,
  bySize,
  formatRate,
  shortBankName,
} from "@/features/marketplace/components/simple-home/home-bank-forex";
import {
  formatPct,
  moveTone,
  sideStats,
} from "@/features/marketplace/components/simple-home/forex-stats";
import { queryKeys } from "@/shared/api/query-keys";
import {
  FOREX_RANGES,
  forexBuckets,
  forexTimestamp,
  forexTrend,
} from "@/features/marketplace/lib/forex-trend";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/shared/components/ui/chart";
import { Calendar } from "@/shared/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";
import { dateFormat, numberFormat } from "@/shared/i18n/translate";

/*
 * Series colours, checked with the dataviz palette validator (light surface): blue for
 * buying, the brand orange for selling. The brand green failed red-green separation
 * against the orange, so buying takes blue.
 */
const BUYING = "#2a62c9";
const SELLING = "#e85e00";

const chartConfig = {
  buying: { label: "forex.buying", color: BUYING },
  selling: { label: "forex.selling", color: SELLING },
} satisfies ChartConfig;

const CHART_TYPES = [
  { value: "line", label: "forex.chartLine", icon: ChartLine },
  { value: "area", label: "forex.chartArea", icon: ChartArea },
  { value: "bar", label: "forex.chartBar", icon: ChartColumn },
] as const;

/** "Buying" or "Selling". */
const SIDE_LABEL = { buying: "forex.buying", selling: "forex.selling" } as const;

type Side = "buying" | "selling";
type Point = { date: string; buying: number | null; selling: number | null };

const shortDate = dateFormat(
  {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  },
  "en-US",
);
/** Axis labels when the chart spans more than a year: "Nov 2025". */
const monthYear = dateFormat(
  {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  },
  "en-US",
);
const longDate = dateFormat(
  {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  },
  "en-US",
);

const DAY_MS = 86_400_000;

/** The history table's dates: "Nov 20, 2026". */
const historyDate = dateFormat(
  {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  },
  "en-US",
);

/** When a snapshot was taken, in Addis Ababa time: "Thu, Nov 19, 2026, 12:16 PM". */
const addisTime = dateFormat(
  {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Addis_Ababa",
  },
  "en-US",
);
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
/** "2026-11-19" moved by `days` calendar days. */
const shiftKey = (key: string, days: number) =>
  new Date(fromKey(key).getTime() + days * DAY_MS).toISOString().slice(0, 10);

/** The last item dated on or before `key`, or undefined when none is. */
function lastOnOrBefore<T extends { date: string }>(items: T[], key: string): T | undefined {
  for (let index = items.length - 1; index >= 0; index--) {
    if (items[index]!.date <= key) return items[index];
  }
  return undefined;
}

/** One bank's USD/ETB rates on its own page: today, the trend, the ranking and the history. */
export function BankForexDetail({ bank }: { bank: string }) {
  const signedIn = useSession().status === "signed-in";
  const { t } = useLanguage();
  const history = useQuery({
    queryKey: queryKeys.bankForexHistory,
    queryFn: () => fetchBankForexHistory("all"),
    enabled: signedIn,
    staleTime: 10 * 60_000,
  });
  // Shared with the home page's rates card: the latest snapshot and the official NBE rate.
  const latest = useQuery({
    queryKey: queryKeys.bankForex,
    queryFn: fetchBankForex,
  });
  /** The day being looked at ("2026-11-19"); undefined means the latest rates. */
  const [date, setDate] = useState<string | undefined>();
  // On a chosen day, the sidebar lists every bank's rates as they stood then.
  const sidebarDay =
    signedIn && date && history.data ? lastOnOrBefore(history.data, date) : undefined;

  return (
    <div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8">
        <div className="min-w-0">
          {!signedIn ? (
            <BankPreview bank={bank} data={latest.data} isPending={latest.isPending} />
          ) : history.isPending ? (
            <div
              role="status"
              aria-label={t("forex.loadingHistory")}
              className={cn(CARD, "space-y-4")}
            >
              <div className="h-10 animate-pulse rounded-lg bg-t-soft" />
              <div className="h-16 animate-pulse rounded-lg bg-t-soft" />
              <div className="h-64 animate-pulse rounded-lg bg-t-soft" />
            </div>
          ) : history.isError ? (
            <div className={CARD}>
              <p role="alert" className="py-10 text-center text-sm text-t-muted">
                {t("forex.historyFailed")}{" "}
                <button
                  type="button"
                  onClick={() => void history.refetch()}
                  className="font-semibold text-t-primary hover:underline"
                >
                  {t("common.retry")}
                </button>
              </p>
            </div>
          ) : (
            <BankHistory
              key={bank}
              bank={bank}
              days={history.data}
              official={latest.data?.official ?? null}
              switcher={<BankSwitcher bank={bank} rates={latest.data?.snapshot?.rates} />}
              date={date}
              onDateChange={setDate}
            />
          )}
        </div>
        <BankSidebar
          bank={bank}
          rates={sidebarDay ? sidebarDay.rates : latest.data?.snapshot?.rates}
          asOf={sidebarDay?.date}
          isPending={latest.isPending}
        />
      </div>
    </div>
  );
}

/** Public current quote; history opens only after the visitor chooses to sign in. */
function BankPreview({
  bank,
  data,
  isPending,
}: {
  bank: string;
  data: BankForex | undefined;
  isPending: boolean;
}) {
  const { t } = useLanguage();
  const snapshot = data?.snapshot;
  const rate = snapshot?.rates.find((item) => item.bank === bank);
  return (
    <div className="space-y-5">
      <section aria-label={t("forex.latestRates")} className={cn(CARD, "space-y-4")}>
        <BankHeader bank={bank} publishedAt={snapshot?.effective_at} source={snapshot?.source} />
        <div className="lg:hidden">
          <BankSwitcher bank={bank} rates={snapshot?.rates} />
        </div>
        {isPending ? (
          <p role="status" className="text-sm text-t-muted">
            {t("forex.loadingRates")}
          </p>
        ) : rate ? (
          <dl className="grid grid-cols-2 gap-3">
            <Stat label={t("forex.sellUsd")} note={t("forex.bankBuys")}>
              {formatRate(rate.buying)}
            </Stat>
            <Stat label={t("forex.buyUsd")} note={t("forex.bankSells")}>
              {formatRate(rate.selling)}
            </Stat>
          </dl>
        ) : (
          <p className="text-sm text-t-muted">{t("forex.noCurrentRates")}</p>
        )}
      </section>
      <section aria-label={t("forex.history")} className={cn(CARD, "space-y-3")}>
        <p className="text-sm text-t-muted">{t("forex.signInForHistory")}</p>
        <button
          type="button"
          onClick={() => openSignIn("forex_history")}
          className="inline-flex min-h-11 items-center rounded-xl bg-t-primary px-5 text-sm font-semibold text-white hover:bg-t-primary/90"
        >
          {t("forex.signInToViewHistory")}
        </button>
      </section>
    </div>
  );
}

/** The white rounded panel every section sits in. */
/** The marketplace's panel style (as on Explore's filter sidebar). */
const CARD = "rounded-3xl border border-t-border bg-t-surface p-5 shadow-[var(--ank-elev)]";
/** A tinted tile inside a panel. */
const TILE = "rounded-2xl bg-t-bg/70 ring-1 ring-inset ring-t-border/70";

/** The bank's name and logo, and when its rates were published. */
function BankHeader({
  bank,
  publishedAt,
  source,
  children,
}: {
  bank: string;
  publishedAt: string | undefined;
  /** Who published the rates, e.g. "Ankuaru". */
  source?: string | undefined;
  /** The date filter, on the right. */
  children?: React.ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <BankLogo bank={bank} className="h-9 w-9" />
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-display text-lg font-bold text-t-ink sm:text-xl">{bank}</h1>
        {publishedAt || source ? (
          <p className="text-xs text-t-muted">
            {publishedAt ? (
              <time dateTime={publishedAt}>{addisTime.format(new Date(publishedAt))}</time>
            ) : null}
            {publishedAt && source ? " · " : null}
            {source ? t("forex.source", { source }) : null}
          </p>
        ) : null}
      </div>
      {children}
    </header>
  );
}

/** Quick jumps back in time, from the latest day. */
const QUICK_DATES = [
  { label: "forex.weekAgo", days: 7 },
  { label: "forex.monthAgo", days: 30 },
  { label: "forex.threeMonthsAgo", days: 91 },
  { label: "forex.yearAgo", days: 365 },
] as const;

/** Pick the day to look at: a calendar (days with rates in bold), quick jumps, and "Latest". */
function DateFilter({
  value,
  first,
  last,
  published,
  isLatest,
  onChange,
}: {
  value: string;
  first: string;
  last: string;
  published: Point[];
  isLatest: boolean;
  onChange: (date: string | undefined) => void;
}) {
  const [open, setOpen] = useState(false);
  const { t } = useLanguage();
  const days = useMemo(() => new Set(published.map((p) => p.date)), [published]);
  const pick = (key: string | undefined) => {
    onChange(key);
    setOpen(false);
  };
  const latest = published.at(-1)?.date ?? last;
  return (
    <div className="flex items-center gap-1.5">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={t("forex.chooseDate")}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-xl border bg-t-surface px-3 text-sm font-semibold text-t-ink shadow-[var(--ank-elev)] transition-colors hover:border-t-primary",
              isLatest ? "border-t-border" : "border-t-cta",
            )}
          >
            <CalendarDays className="h-4 w-4 text-t-primary" aria-hidden />
            {isLatest ? t("forex.latest") : historyDate.format(fromKey(value))}
            <ChevronDown className="h-3.5 w-3.5 text-t-muted" aria-hidden />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="theme-digital w-auto rounded-2xl border-t-border bg-t-surface p-3 font-sans text-t-ink"
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <Calendar
              mode="single"
              selected={toLocalDate(value)}
              onSelect={(day) => {
                if (!day) return;
                const key = toKey(day);
                pick(key >= latest ? undefined : key);
              }}
              defaultMonth={toLocalDate(value)}
              startMonth={toLocalDate(first)}
              endMonth={toLocalDate(last)}
              disabled={(day) => {
                const key = toKey(day);
                return key < first || key > last;
              }}
              modifiers={{ published: (day) => days.has(toKey(day)) }}
              modifiersClassNames={{ published: "font-bold text-t-primary" }}
              className="bg-transparent p-0"
            />
            <div className="flex flex-row flex-wrap gap-1.5 border-t border-t-border pt-3 sm:w-32 sm:flex-col sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
              <button
                type="button"
                onClick={() => pick(undefined)}
                className={cn(
                  "h-8 rounded-lg px-2.5 text-left text-xs font-semibold transition-colors",
                  isLatest ? "bg-t-primary text-white" : "text-t-ink hover:bg-t-soft",
                )}
              >
                {t("forex.latest")}
              </button>
              {QUICK_DATES.map((quick) => {
                const key = shiftKey(latest, -quick.days);
                if (key < first) return null;
                return (
                  <button
                    key={quick.days}
                    type="button"
                    onClick={() => pick(key)}
                    className="h-8 rounded-lg px-2.5 text-left text-xs font-semibold text-t-ink transition-colors hover:bg-t-soft"
                  >
                    {t(quick.label)}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="mt-2 text-[11px] text-t-muted">{t("forex.boldDays")}</p>
        </PopoverContent>
      </Popover>
    </div>
  );
}

/**
 * Every bank's latest rates beside the chart, largest banks first. The open bank is
 * highlighted; any other row opens that bank's page.
 */
function BankSidebar({
  bank,
  rates,
  asOf,
  isPending,
}: {
  bank: string;
  rates: BankForexRate[] | undefined;
  /** The day these rates are from, when not the latest. */
  asOf?: string | undefined;
  isPending: boolean;
}) {
  const { status } = useSession();
  const { t } = useLanguage();
  const isLoggedIn = status === "signed-in";
  const sorted = useMemo(
    () =>
      (rates ?? [])
        .filter(
          (rate) =>
            (rate.buying !== null || rate.selling !== null) && !CENTRAL_BANK.test(rate.bank),
        )
        .sort(bySize),
    [rates],
  );
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const shown = query ? sorted.filter((rate) => rate.bank.toLowerCase().includes(query)) : sorted;

  const bestBuying = useMemo(
    () =>
      [...sorted]
        .filter((r) => r.buying !== null)
        .sort((a, b) => (b.buying ?? 0) - (a.buying ?? 0))[0],
    [sorted],
  );
  const bestSelling = useMemo(
    () =>
      [...sorted]
        .filter((r) => r.selling !== null)
        .sort((a, b) => (a.selling ?? 0) - (b.selling ?? 0))[0],
    [sorted],
  );

  return (
    <aside
      aria-labelledby="forex-banks-heading"
      className={cn(CARD, "flex flex-col gap-3 lg:sticky lg:top-24")}
    >
      {/* Best buying / selling highlights */}
      {(bestBuying ?? bestSelling) && !isPending ? (
        <div className="grid grid-cols-2 gap-2">
          {bestBuying && (
            <div className="rounded-2xl bg-emerald-50 px-3 py-2.5 ring-1 ring-emerald-200">
              <p className="text-[11px] font-semibold text-emerald-700">{t("forex.bestBuying")}</p>
              <p className="mt-0.5 truncate text-xs font-bold text-t-ink">
                {shortBankName(bestBuying.bank)}
              </p>
              <p className="text-sm font-extrabold tabular-nums text-emerald-700">
                {formatRate(bestBuying.buying)}
              </p>
            </div>
          )}
          {bestSelling && (
            <div className="rounded-2xl bg-blue-50 px-3 py-2.5 ring-1 ring-blue-200">
              <p className="text-[11px] font-semibold text-blue-700">{t("forex.bestSelling")}</p>
              <p className="mt-0.5 truncate text-xs font-bold text-t-ink">
                {shortBankName(bestSelling.bank)}
              </p>
              <p className="text-sm font-extrabold tabular-nums text-blue-700">
                {formatRate(bestSelling.selling)}
              </p>
            </div>
          )}
        </div>
      ) : null}

      {/* The title, with the average across every bank (not just the search matches). */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="forex-banks-heading" className="font-display text-base font-bold text-t-ink">
            {t("forex.compareBanks")}
          </h2>
          {sorted.length > 0 ? (
            <p className="text-xs text-t-muted">
              {t("forex.averageBanks", { count: sorted.length })}
              {asOf ? <> · {shortDate.format(fromKey(asOf))}</> : null}
            </p>
          ) : null}
        </div>
        {sorted.length > 0 ? (
          <dl className="flex gap-3 text-right">
            {(["buying", "selling"] as const).map((side) => (
              <div key={side}>
                <dt className="text-[11px] text-t-muted">{t(SIDE_LABEL[side])}</dt>
                <dd className="text-sm font-bold tabular-nums text-t-ink">
                  {formatRate(average(sorted, side))}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      <label className="relative block">
        <span className="sr-only">{t("forex.searchBanks")}</span>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-t-muted"
          aria-hidden
        />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("forex.searchBanks")}
          className="h-10 w-full rounded-2xl border border-t-border bg-t-surface pl-9 pr-3 text-sm text-t-ink shadow-[var(--ank-elev)] transition-shadow placeholder:text-t-muted focus:border-t-primary focus:outline-none focus:ring-4 focus:ring-t-primary/10"
        />
      </label>

      {isPending ? (
        <div role="status" aria-label={t("forex.loadingBanks")} className="space-y-2">
          {[0, 1, 2, 3, 4, 5].map((key) => (
            <div key={key} className="h-9 animate-pulse rounded-lg bg-t-soft" />
          ))}
        </div>
      ) : !sorted.length ? (
        <p className="text-sm text-t-muted">{t("forex.noRatesYet")}</p>
      ) : !shown.length ? (
        <p className="text-sm text-t-muted">{t("forex.noBanksMatch", { query: search.trim() })}</p>
      ) : (
        <div className="relative">
          <div
            className={cn(
              "thin-scroll -mx-2 overflow-x-hidden pr-1",
              isLoggedIn ? "max-h-[60dvh] overflow-y-auto" : "overflow-hidden",
            )}
          >
            {/* Fixed columns: long names shorten with "…" so both rates always fit. */}
            <table className="w-full table-fixed text-sm">
              <caption className="sr-only">{t("forex.tableCaption")}</caption>
              <colgroup>
                <col />
                <col className="w-[4.75rem]" />
                <col className="w-[4.75rem]" />
              </colgroup>
              <thead className="sticky top-0 z-10 bg-t-bg text-xs text-t-muted">
                <tr>
                  <th scope="col" className="rounded-l-lg px-2 py-2 text-left font-medium">
                    {t("forex.bank")}
                  </th>
                  <th scope="col" className="px-1 py-2 text-right font-medium">
                    {t("forex.buying")}
                  </th>
                  <th scope="col" className="rounded-r-lg py-2 pl-1 pr-2 text-right font-medium">
                    {t("forex.selling")}
                  </th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {shown.map((rate, index) => {
                  const mine = rate.bank === bank;
                  const locked = !isLoggedIn && index > 0;
                  return (
                    <tr
                      key={rate.bank}
                      aria-current={mine ? "page" : undefined}
                      // Blurred for visitors: the row asks them to sign in rather than
                      // opening the bank, whose page would show its rates in full.
                      aria-hidden={locked || undefined}
                      onClick={locked ? () => openSignIn("forex_banks") : undefined}
                      className={cn(
                        "border-b border-t-border/70 transition-colors last:border-0",
                        mine ? "bg-t-money/45" : "hover:bg-t-soft/50",
                        locked && "cursor-pointer select-none blur-[6px]",
                      )}
                    >
                      <th scope="row" className="px-2 py-1.5 text-left font-medium">
                        <Link
                          to="/forex/$bank"
                          params={{ bank: rate.bank }}
                          title={locked ? undefined : rate.bank}
                          tabIndex={locked ? -1 : undefined}
                          className={cn(
                            "flex min-w-0 items-center gap-2 text-t-ink",
                            mine ? "font-semibold" : "hover:text-t-primary",
                            locked && "pointer-events-none",
                          )}
                        >
                          <BankLogo bank={rate.bank} className="h-6 w-6 shrink-0 text-[9px]" />
                          <span className="truncate">{shortBankName(rate.bank)}</span>
                        </Link>
                      </th>
                      <td className="px-1 py-1.5 text-right text-t-ink">
                        {formatRate(rate.buying)}
                      </td>
                      <td className="py-1.5 pl-1 pr-2 text-right text-t-ink">
                        {formatRate(rate.selling)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!isLoggedIn && shown.length > 1 && (
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 rounded-b-2xl bg-gradient-to-t from-t-surface via-t-surface/90 to-transparent pb-4 pt-16">
              <p className="text-xs font-semibold text-t-ink">
                {t("forex.signInAllBanks", { count: shown.length })}
              </p>
              <SignInLink className="inline-flex h-9 items-center rounded-xl bg-t-primary px-4 text-sm font-bold text-white shadow-sm hover:bg-t-primary/90">
                {t("common.signIn")}
              </SignInLink>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}

function BankHistory({
  bank,
  days: allDays,
  official,
  switcher,
  date,
  onDateChange,
}: {
  bank: string;
  days: BankForexDay[];
  official: NonNullable<BankForex["official"]> | null;
  /** The bank picker shown on phones. */
  switcher: React.ReactNode;
  /** The chosen day ("2026-11-19"), or undefined for the latest. */
  date: string | undefined;
  onDateChange: (date: string | undefined) => void;
}) {
  /** This bank's rates on each day it published, oldest first. */
  const days = useMemo(
    () =>
      allDays
        .flatMap((day): Point[] => {
          const rate = day.rates.find((r) => r.bank === bank);
          return rate && (rate.buying !== null || rate.selling !== null)
            ? [{ date: day.date, buying: rate.buying, selling: rate.selling }]
            : [];
        })
        .sort((a, b) => a.date.localeCompare(b.date)),
    [allDays, bank],
  );
  const today = days.at(-1);
  const { t } = useLanguage();
  const [range, setRange] = useState<number>(30);
  const [chartType, setChartType] = useState<(typeof CHART_TYPES)[number]["value"]>("line");
  const [showAll, setShowAll] = useState(false);
  const trend = useMemo(() => forexTrend(days, range), [days, range]);

  if (!today || !trend) {
    return (
      <div className={CARD}>
        <BankHeader bank={bank} publishedAt={undefined} />
        <p className="py-10 text-center text-sm text-t-muted">{t("forex.noHistoryYet")}</p>
      </div>
    );
  }
  const { points, start, end, ticks } = trend;
  // Daily bars get hairline-thin past a month, so long periods show one bar per week or month.
  const bucket = chartType !== "bar" || range <= 30 ? null : range <= 90 ? "week" : "month";
  const chartPoints = bucket ? forexBuckets(points, start, end, bucket) : points;

  // The day on show: the chosen date (or the last one published before it), else the latest.
  const view = date === undefined ? today : (lastOnOrBefore(days, date) ?? days[0] ?? today);
  const viewIndex = days.indexOf(view);
  const before = viewIndex > 0 ? days[viewIndex - 1] : undefined;
  const isLatest = view === today;
  // Where the chosen day sits on the chart: its own point, or the week/month bar holding it.
  const viewTime = forexTimestamp(view.date);
  const viewPoint = bucket
    ? chartPoints.filter((p) => p.timestamp <= viewTime).at(-1)
    : chartPoints.find((p) => p.date === view.date);
  // A chosen day without its own rates shows the last ones before it.
  const carried = date !== undefined && date !== view.date;
  // Every bank's rates on that day, for the ranking and the converter tip.
  const viewSnapshot = allDays.find((day) => day.date === view.date);
  const rank = (side: Side) => {
    const value = view[side];
    if (value === null || !viewSnapshot) return null;
    const ranked = rankBanks(viewSnapshot, side);
    // Ties share a place: 1 + how many banks are strictly better.
    const place =
      ranked.filter((r) => (side === "buying" ? r.value > value : r.value < value)).length + 1;
    return { place, of: ranked.length };
  };
  const sellRank = rank("buying");
  const buyRank = rank("selling");
  const recent = [...days].reverse();
  const historyRows = showAll ? recent : recent.slice(0, HISTORY_ROWS);

  return (
    <div className="space-y-5">
      {/* Who and when, and the quote at a glance. */}
      <section aria-label={t("forex.latestRates")} className={cn(CARD, "space-y-4")}>
        <BankHeader
          bank={bank}
          publishedAt={viewSnapshot?.effective_at}
          source={viewSnapshot?.source}
        >
          <DateFilter
            value={view.date}
            first={days[0]!.date}
            last={[today.date, toKey(new Date())].sort().at(-1)!}
            published={days}
            isLatest={isLatest}
            onChange={onDateChange}
          />
        </BankHeader>
        <div className="lg:hidden">{switcher}</div>
        {isLatest ? (
          <Freshness bankDay={viewSnapshot} newest={allDays.at(-1)} />
        ) : (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {t("forex.showingRatesFor")}{" "}
            <span className="font-semibold">{historyDate.format(fromKey(view.date))}</span>
            {carried ? (
              <> {t("forex.noNewRatesOn", { date: historyDate.format(fromKey(date!)) })}</>
            ) : null}
            .{" "}
            <button
              type="button"
              onClick={() => onDateChange(undefined)}
              className="font-semibold text-t-primary hover:underline"
            >
              {t("forex.backToLatest")}
            </button>
          </p>
        )}

        {/* The quote at a glance. */}
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label={t("forex.sellUsd")} note={t("forex.bankBuys")}>
            <span className="text-t-ink">{formatRate(view.buying)}</span>
            <Change
              value={
                view.buying !== null && before?.buying != null ? view.buying - before.buying : null
              }
            />
          </Stat>
          <Stat label={t("forex.buyUsd")} note={t("forex.bankSells")}>
            <span className="text-t-ink">{formatRate(view.selling)}</span>
            <Change
              value={
                view.selling !== null && before?.selling != null
                  ? view.selling - before.selling
                  : null
              }
            />
          </Stat>
          <Stat label={t("forex.rank")}>
            <span className="text-t-ink">
              {sellRank ? `#${sellRank.place}` : "—"}
              <span className="text-t-muted"> / </span>
              {buyRank ? `#${buyRank.place}` : "—"}
            </span>
            <span className="text-[11px] font-normal text-t-muted">
              {t("forex.ofBanks", { count: sellRank?.of ?? buyRank?.of ?? 0 })}
            </span>
          </Stat>
          <Stat label={t("forex.nbeOfficial")}>
            <span className="text-t-ink">{official ? formatRate(official.rate) : "—"}</span>
          </Stat>
        </dl>
      </section>

      {/* The chart, as the page's centre. */}
      <section aria-labelledby="forex-trend-heading" className={CARD}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <h2 id="forex-trend-heading" className="font-display text-base font-bold text-t-ink">
              {t("forex.trend")}
            </h2>
            <span className="flex gap-3 text-xs text-t-muted">
              {(["buying", "selling"] as const).map((side) => (
                <span key={side} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-0.5 w-3 rounded-full"
                    style={{ background: side === "buying" ? BUYING : SELLING }}
                    aria-hidden
                  />
                  {t(SIDE_LABEL[side])}
                </span>
              ))}
            </span>
          </div>
          <div
            role="group"
            aria-label={t("forex.dateRange")}
            className="flex gap-0.5 rounded-full bg-t-bg p-1 ring-1 ring-inset ring-t-border/70"
          >
            {FOREX_RANGES.map((r) => (
              <button
                key={r.days}
                type="button"
                aria-pressed={range === r.days}
                onClick={() => setRange(r.days)}
                className={cn(
                  "h-8 min-w-10 rounded-full px-3 text-xs font-semibold transition-all",
                  range === r.days
                    ? "bg-t-surface text-t-primary shadow-sm ring-1 ring-t-border/70"
                    : "text-t-muted hover:bg-t-surface hover:text-t-ink",
                )}
              >
                {t(r.label)}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-t-border/60 pt-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-t-primary/10 text-t-primary">
              <CalendarDays className="h-[18px] w-[18px]" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-t-ink">
                {historyDate.format(start)} – {historyDate.format(end)}
              </p>
              <p className="text-[11px] leading-4 text-t-muted">{t("forex.endsLatest")}</p>
            </div>
          </div>
          <div
            role="group"
            aria-label={t("forex.chartType")}
            className="flex gap-0.5 rounded-full bg-t-bg p-1 ring-1 ring-inset ring-t-border/70"
          >
            {CHART_TYPES.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={chartType === value}
                onClick={() => setChartType(value)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-all",
                  chartType === value
                    ? "bg-t-primary text-white shadow-[0_4px_12px_-4px_var(--t-primary)]"
                    : "text-t-muted hover:bg-t-surface hover:text-t-ink",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {t(label)}
              </button>
            ))}
          </div>
        </div>

        <ChartContainer
          config={{
            buying: { ...chartConfig.buying, label: t("forex.buying") },
            selling: { ...chartConfig.selling, label: t("forex.selling") },
          }}
          className="mt-2 aspect-auto h-52 w-full sm:h-60 [&_.recharts-cartesian-axis-tick_text]:fill-[var(--t-muted)]"
        >
          <ComposedChart
            // Redraw from scratch on a new range or chart type instead of morphing the old lines.
            key={`${range}-${chartType}`}
            data={chartPoints}
            margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
            onClick={(state) => {
              const key = (state as { activePayload?: { payload?: Point }[] } | null)
                ?.activePayload?.[0]?.payload?.date;
              if (key) onDateChange(key === today.date ? undefined : key);
            }}
          >
            <CartesianGrid vertical={false} stroke="var(--t-border)" strokeOpacity={0.7} />
            {bucket ? (
              // Weekly / monthly bars: one even slot each, labelled by the period's start.
              <XAxis
                dataKey="timestamp"
                type="category"
                tickLine={false}
                axisLine={false}
                minTickGap={16}
                tickFormatter={(timestamp: number) =>
                  (bucket === "month" ? monthYear : shortDate).format(timestamp)
                }
              />
            ) : (
              <XAxis
                dataKey="timestamp"
                type="number"
                scale="time"
                domain={start === end ? [start - DAY_MS / 2, end + DAY_MS / 2] : [start, end]}
                ticks={ticks}
                padding={{ left: 16, right: 16 }}
                allowDataOverflow
                tickLine={false}
                axisLine={false}
                minTickGap={32}
                tickFormatter={(timestamp: number) =>
                  (range >= 365 && end - start > 90 * DAY_MS ? monthYear : shortDate).format(
                    timestamp,
                  )
                }
              />
            )}
            <YAxis
              width={52}
              tickLine={false}
              axisLine={false}
              domain={chartType === "bar" ? [0, "auto"] : ["auto", "auto"]}
              tickFormatter={(value: number) => formatRate(value)}
            />
            <ChartTooltip
              cursor={{ stroke: "var(--t-muted)", strokeDasharray: "3 3" }}
              content={<ChartTip />}
            />
            {!isLatest && viewPoint ? (
              <ReferenceLine x={viewPoint.timestamp} stroke="var(--t-cta)" strokeDasharray="4 3" />
            ) : null}
            {(["buying", "selling"] as const).map((side) => {
              const color = side === "buying" ? BUYING : SELLING;
              if (chartType === "bar") {
                return (
                  <Bar
                    key={side}
                    dataKey={side}
                    fill={color}
                    maxBarSize={bucket ? 28 : 16}
                    radius={[4, 4, 0, 0]}
                  />
                );
              }
              if (chartType === "area") {
                return (
                  <Area
                    key={side}
                    dataKey={side}
                    stroke={color}
                    fill={color}
                    fillOpacity={0.12}
                    strokeWidth={2}
                    baseValue="dataMin"
                    dot={points.length <= 10 ? { r: 3, fill: color, strokeWidth: 0 } : false}
                    activeDot={{ r: 5, stroke: "var(--t-surface)", strokeWidth: 2 }}
                  />
                );
              }
              return (
                <Line
                  key={side}
                  dataKey={side}
                  stroke={color}
                  strokeWidth={2}
                  dot={points.length <= 10 ? { r: 3, fill: color, strokeWidth: 0 } : false}
                  activeDot={{ r: 5, stroke: "var(--t-surface)", strokeWidth: 2 }}
                />
              );
            })}
          </ComposedChart>
        </ChartContainer>
      </section>

      {/* Moves and the converter, side by side. */}
      <div className="grid gap-5 md:grid-cols-2">
        <section aria-labelledby="forex-moves-heading" className={cn(CARD, "min-w-0")}>
          <h2 id="forex-moves-heading" className="font-display text-base font-bold text-t-ink">
            {t("forex.performance")}
          </h2>
          <QuoteStats series={days} />
        </section>
        <Converter bank={bank} today={view} day={viewSnapshot} />
      </div>

      {/* The latest days; the rest on request. */}
      <section aria-labelledby="forex-table-heading" className={CARD}>
        <div className="flex items-center justify-between gap-2">
          <h2 id="forex-table-heading" className="font-display text-base font-bold text-t-ink">
            {t("forex.historyTitle")}
          </h2>
          {recent.length > HISTORY_ROWS ? (
            <button
              type="button"
              aria-expanded={showAll}
              onClick={() => setShowAll((open) => !open)}
              className="text-xs font-semibold text-t-primary hover:underline"
            >
              {showAll ? t("common.showLess") : t("forex.showAllDays", { count: recent.length })}
            </button>
          ) : null}
        </div>
        <div
          className={cn(
            "thin-scroll mt-3 overflow-y-auto rounded-2xl border border-t-border",
            showAll && "max-h-80",
          )}
        >
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-t-bg text-xs text-t-muted">
              <tr>
                <th scope="col" className="px-3 py-1.5 text-left font-medium">
                  {t("common.date")}
                </th>
                <th scope="col" className="px-3 py-1.5 text-right font-medium">
                  {t("forex.buying")}
                </th>
                <th scope="col" className="px-3 py-1.5 text-right font-medium">
                  {t("forex.selling")}
                </th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {historyRows.map((p, index) => {
                // The next row in `recent` is the day before (newest first).
                const prior = recent[index + 1];
                return (
                  <tr
                    key={p.date}
                    onClick={() => onDateChange(p.date === today.date ? undefined : p.date)}
                    aria-selected={p.date === view.date}
                    className={cn(
                      "cursor-pointer border-t border-t-border/60 transition-colors hover:bg-t-soft/50",
                      p.date === view.date && "bg-t-cta/10 font-semibold",
                    )}
                  >
                    <td className="px-3 py-1.5 text-left text-t-muted">
                      {historyDate.format(fromKey(p.date))}
                    </td>
                    {(["buying", "selling"] as const).map((side) => {
                      const value = p[side];
                      const was = prior?.[side] ?? null;
                      return (
                        <td key={side} className="px-3 py-1.5 text-right">
                          <span className="font-medium text-t-ink">{formatRate(value)}</span>
                          <span className="ml-2 inline-block w-14 text-right">
                            <Change value={value !== null && was !== null ? value - was : null} />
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

/** How many days the history shows before "Show all". */
const HISTORY_ROWS = 7;

/** One figure in the quote strip. */
function Stat({
  label,
  note,
  className,
  children,
}: {
  label: string;
  note?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn(TILE, "px-3.5 py-3", className)}>
      <dt className="text-xs text-t-muted">
        <span className="font-semibold text-t-ink">{label}</span>
        {note ? <span> · {note}</span> : null}
      </dt>
      <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-2 font-display text-base font-bold tabular-nums">
        {children}
      </dd>
    </div>
  );
}

/** Each side's moves over a day, a month and a year, and its highest and lowest on record. */
function QuoteStats({ series }: { series: Point[] }) {
  const { t } = useLanguage();
  const rows = (["buying", "selling"] as const).map((side) => ({
    side,
    color: side === "buying" ? BUYING : SELLING,
    stats: sideStats(series, side),
  }));
  const head = "px-2 py-2 text-right text-xs font-medium text-t-muted";
  const cell = "px-2 py-2 text-right tabular-nums";
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="w-full min-w-[340px] text-sm">
        <caption className="sr-only">{t("forex.movesCaption")}</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(head, "pl-0 text-left")}>
              <span className="sr-only">{t("forex.side")}</span>
            </th>
            <th scope="col" className={head}>
              {t("forex.oneDay")}
            </th>
            <th scope="col" className={head}>
              {t("forex.oneMonth")}
            </th>
            <th scope="col" className={head}>
              {t("forex.oneYear")}
            </th>
            <th scope="col" className={head}>
              {t("forex.high")}
            </th>
            <th scope="col" className={cn(head, "pr-0")}>
              {t("forex.low")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ side, color, stats }) => (
            <tr key={side}>
              <th scope="row" className="py-2 pr-2 text-left text-xs font-medium text-t-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  {t(SIDE_LABEL[side])}
                </span>
              </th>
              <td className={cn(cell, moveTone(stats?.day))}>{formatPct(stats?.day)}</td>
              <td className={cn(cell, moveTone(stats?.month))}>{formatPct(stats?.month)}</td>
              <td className={cn(cell, moveTone(stats?.year))}>{formatPct(stats?.year)}</td>
              <td className={cn(cell, "text-t-ink")}>{formatRate(stats?.high.value ?? null)}</td>
              <td className={cn(cell, "pr-0 text-t-ink")}>
                {formatRate(stats?.low.value ?? null)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** When the shown rates were published, and a warning when this bank has fallen behind. */
function Freshness({
  bankDay,
  newest,
}: {
  bankDay?: BankForexDay | undefined;
  newest?: BankForexDay | undefined;
}) {
  const { t } = useLanguage();
  if (!bankDay) return null;
  // The header already shows when; this only warns when the bank has fallen behind.
  const behind = newest && newest.date !== bankDay.date;
  if (!behind) return null;
  return (
    <div className="text-xs text-t-muted">
      {behind ? (
        <p className="font-medium text-amber-700">
          {t("forex.bankBehind", { date: shortDate.format(fromKey(newest.date)) })}
        </p>
      ) : null}
    </div>
  );
}

type Ranked = { bank: string; value: number };

const CENTRAL_BANK = /^national bank\b|national bank of ethiopia|\(nbe\)/i;

/** Banks with a rate on `side`, best for the customer first (highest buying, lowest selling). */
function rankBanks(day: BankForexDay, side: Side): Ranked[] {
  return (
    day.rates
      // The central bank publishes a reference rate; it does not trade with customers.
      .filter((rate) => !CENTRAL_BANK.test(rate.bank))
      .flatMap((rate) => (rate[side] === null ? [] : [{ bank: rate.bank, value: rate[side] }]))
      .sort((a, b) => (side === "buying" ? b.value - a.value : a.value - b.value))
  );
}

const money = numberFormat({ minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Turns an amount into the other currency at this bank's rate, and says when
 * another bank would give a better deal that day. "From USD" changes dollars
 * into birr at the bank's buying rate; "To USD" changes birr into dollars at
 * its selling rate.
 */
function Converter({
  bank,
  today,
  day,
}: {
  bank: string;
  today: Point;
  day: BankForexDay | undefined;
}) {
  const [mode, setMode] = useState<"from" | "to">("from");
  const { t } = useLanguage();
  const [amount, setAmount] = useState("100");
  const side: Side = mode === "from" ? "buying" : "selling";
  const rate = today[side];
  const value = Number(amount.replace(/,/g, ""));
  const valid = amount.trim() !== "" && Number.isFinite(value) && value > 0;
  /** What the amount comes to at `at` ETB per USD. */
  const convert = (at: number) => (mode === "from" ? value * at : value / at);
  const result = valid && rate !== null && rate > 0 ? convert(rate) : null;
  const best = day ? rankBanks(day, side)[0] : undefined;
  const better =
    best && rate !== null && best.bank !== bank && best.value !== rate ? best : undefined;
  const gain =
    better && valid && rate !== null && rate > 0 && better.value > 0
      ? Math.abs(convert(better.value) - convert(rate))
      : null;
  const [inputCurrency, outputCurrency] = mode === "from" ? ["USD", "ETB"] : ["ETB", "USD"];

  const switchMode = (next: "from" | "to") => {
    if (next === mode) return;
    // Carry the amount over: show what was the result as the new input.
    if (result !== null) setAmount(String(Math.round(result * 100) / 100));
    setMode(next);
  };

  return (
    <section aria-labelledby="forex-convert-heading" className={cn(CARD, "min-w-0")}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="forex-convert-heading" className="font-display text-base font-bold text-t-ink">
          {t("forex.convert")}
        </h2>
        <div
          role="group"
          aria-label={t("forex.whatToDo")}
          className="flex rounded-xl bg-t-bg/70 p-0.5 ring-1 ring-inset ring-t-border/70"
        >
          {(
            [
              ["from", "forex.fromUsd"],
              ["to", "forex.toUsd"],
            ] as const
          ).map(([option, label]) => (
            <button
              key={option}
              type="button"
              aria-pressed={mode === option}
              onClick={() => switchMode(option)}
              className={cn(
                "h-7 rounded-lg px-2.5 text-xs font-semibold transition-colors",
                mode === option
                  ? "bg-t-surface text-t-ink shadow-sm"
                  : "text-t-muted hover:text-t-ink",
              )}
            >
              {t(label)}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <label className="flex h-10 w-32 shrink-0 items-center rounded-xl border border-t-border bg-t-surface px-3 text-sm font-semibold focus-within:border-t-primary focus-within:ring-4 focus-within:ring-t-primary/10">
          <span className="sr-only">
            {t(mode === "from" ? "forex.amountUsd" : "forex.amountEtb")}
          </span>
          <input
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="w-full min-w-0 bg-transparent tabular-nums text-t-ink outline-none"
          />
          <span className="pl-1 text-xs text-t-muted">{inputCurrency}</span>
        </label>
        <ArrowRight className="h-4 w-4 shrink-0 text-t-muted" aria-hidden />
        <output
          aria-live="polite"
          className="min-w-0 truncate font-display text-base font-bold tabular-nums text-t-ink"
        >
          {result === null ? "—" : money.format(result)}{" "}
          <span className="text-xs font-semibold text-t-muted">{outputCurrency}</span>
        </output>
      </div>
      {rate !== null && (
        <p className="mt-1 text-[11px] text-t-muted tabular-nums">1 USD = {formatRate(rate)} ETB</p>
      )}

      {better ? (
        <p className="mt-2 text-xs text-t-muted">
          <Link
            to="/forex/$bank"
            params={{ bank: better.bank }}
            className="font-semibold text-t-primary hover:underline"
          >
            {shortBankName(better.bank)}
          </Link>{" "}
          {gain !== null ? (
            <span className="font-semibold text-emerald-700">
              {mode === "from"
                ? t("forex.paysMore", { amount: money.format(gain) })
                : t("forex.givesMore", { amount: money.format(gain) })}
            </span>
          ) : (
            <>
              {mode === "from" ? t("forex.pays") : t("forex.charges")} {formatRate(better.value)}
            </>
          )}
        </p>
      ) : rate !== null && best?.bank === bank ? (
        <p className="mt-2 text-xs font-semibold text-emerald-700">{t("forex.bestToday")}</p>
      ) : null}
    </section>
  );
}

/** A quick way to jump to another bank, for phones where the bank list is far below. */
function BankSwitcher({ bank, rates }: { bank: string; rates: BankForexRate[] | undefined }) {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const banks = useMemo(() => [...(rates ?? [])].sort(bySize).map((rate) => rate.bank), [rates]);
  if (banks.length < 2) return null;
  return (
    <label className="block w-full">
      <span className="sr-only">{t("forex.switchBank")}</span>
      <select
        value={banks.includes(bank) ? bank : ""}
        onChange={(event) =>
          void navigate({ to: "/forex/$bank", params: { bank: event.target.value } })
        }
        className="h-10 w-full rounded-xl border border-t-border bg-t-surface px-3 text-sm font-medium text-t-ink focus:border-t-primary focus:outline-none"
      >
        {!banks.includes(bank) && <option value="">{t("forex.switchBankPlaceholder")}</option>}
        {banks.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

function Change({ value }: { value: number | null }) {
  const { t } = useLanguage();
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
      <span className="sr-only">
        {flat ? t("forex.unchanged") : up ? t("forex.up") : t("forex.down")}
      </span>
      {flat ? "" : `${up ? "+" : "−"}${formatRate(Math.abs(value))}`}
    </span>
  );
}

function ChartTip({ active, payload }: { active?: boolean; payload?: { payload?: Point }[] }) {
  const point = payload?.[0]?.payload;
  const { t } = useLanguage();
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
            {t(SIDE_LABEL[side])}
          </span>
          <span className="font-semibold tabular-nums text-t-ink">{formatRate(point[side])}</span>
        </div>
      ))}
    </div>
  );
}
