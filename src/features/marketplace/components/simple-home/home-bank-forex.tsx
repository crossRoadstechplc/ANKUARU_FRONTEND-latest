import { useMemo, useRef, useState } from "react";
import Autoplay from "embla-carousel-autoplay";
import { useQuery } from "@tanstack/react-query";
import { Landmark, RefreshCw, TrendingDown, TrendingUp } from "lucide-react";
import { fetchBankForex, type BankForexRate } from "@/features/marketplace/api/forex.api";
import { queryKeys } from "@/shared/api/query-keys";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/shared/components/ui/carousel";
import { cn } from "@/shared/lib/utils";

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "Africa/Addis_Ababa",
});
const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Addis_Ababa",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const rateFormat = new Intl.NumberFormat("en", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatRate = (value: number | null) =>
  value === null ? "—" : rateFormat.format(value);

type Side = "buying" | "selling";
type Change = { buying: number | null; selling: number | null };

/** How each bank's rates moved since the previous snapshot (null when unknown). */
export function changes(rates: BankForexRate[], previous: BankForexRate[] | undefined) {
  const before = new Map((previous ?? []).map((rate) => [rate.bank, rate]));
  const diff = (now: number | null, then: number | null | undefined) =>
    now === null || then === null || then === undefined ? null : now - then;
  return new Map<string, Change>(
    rates.map((rate) => [
      rate.bank,
      {
        buying: diff(rate.buying, before.get(rate.bank)?.buying),
        selling: diff(rate.selling, before.get(rate.bank)?.selling),
      },
    ]),
  );
}

export function average(rates: BankForexRate[], side: Side) {
  const known = rates.map((rate) => rate[side]).filter((value): value is number => value !== null);
  return known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : null;
}

/**
 * How the average rate on one side moved, counting only banks that quote that
 * side in both snapshots. Averages over different sets of banks (the feed often
 * lists more or fewer banks from one day to the next) would show a "change" even
 * when no bank's rate moved. Null when no bank can be compared.
 */
export function averageChange(
  rates: BankForexRate[],
  previous: BankForexRate[] | undefined,
  side: Side,
): { now: number; then: number } | null {
  if (!previous) return null;
  const before = new Map(previous.map((rate) => [rate.bank, rate[side]]));
  let now = 0;
  let then = 0;
  let count = 0;
  for (const rate of rates) {
    const old = before.get(rate.bank);
    if (rate[side] === null || old === null || old === undefined) continue;
    now += rate[side];
    then += old;
    count += 1;
  }
  return count ? { now: now / count, then: then / count } : null;
}

/** Badge letters: "Commercial Bank of Ethiopia" → "CE", "Awash Bank" → "AW". */
function initials(bank: string) {
  const words = bank
    .split(/\s+/)
    .filter((word) => /^\p{L}/u.test(word) && !/^(bank|of|s\.?c\.?)$/i.test(word));
  const letters =
    words.length > 1
      ? words
          .slice(0, 2)
          .map((word) => word[0])
          .join("")
      : (words[0] ?? bank).slice(0, 2);
  return letters.toUpperCase();
}

/** Logos in /public/banks, matched by a distinctive word in the bank's name. */
const BANK_LOGOS: [RegExp, string][] = [
  [/\babay\b/i, "abay.png"],
  [/abyssinia/i, "abyssinia.png"],
  [/addis/i, "addis.png"],
  [/amhara/i, "amhara.png"],
  [/awash/i, "awash.png"],
  [/berhan|birihan|birhan/i, "berhan.png"],
  [/bunna/i, "bunna.png"],
  [/cooperative|\bcoop/i, "coop.png"],
  [/dashen/i, "dashen.jpg"],
  [/development bank|\(dbe\)/i, "dbe.png"],
  [/\benat\b/i, "enat.png"],
  [/gadaa/i, "gadaa.jpg"],
  [/global/i, "global.png"],
  // Only the central bank: "Lion International Bank" also contains "national bank".
  [/^national bank\b|national bank of ethiopia|\(nbe\)/i, "nbe.png"],
  [/\bnib\b/i, "nib.png"],
  // After "Cooperative Bank of Oromia", which also mentions Oromia.
  [/oromia/i, "oromia.png"],
  [/zemen/i, "zemen.png"],
];

function bankLogo(bank: string) {
  const match = BANK_LOGOS.find(([pattern]) => pattern.test(bank));
  return match ? `/banks/${match[1]}` : null;
}

/** The bank's logo, or its initials when there is no logo or it fails to load. */
export function BankLogo({ bank, className }: { bank: string; className?: string }) {
  const logo = bankLogo(bank);
  const [failed, setFailed] = useState(false);
  return (
    <span
      aria-hidden
      className={cn(
        "grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full border border-t-border bg-white text-xs font-bold text-t-primary",
        className,
      )}
    >
      {logo && !failed ? (
        <img
          src={logo}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain p-1"
        />
      ) : (
        initials(bank) || <Landmark className="h-4 w-4" />
      )}
    </span>
  );
}

export function HomeBankForex() {
  const query = useQuery({
    queryKey: queryKeys.bankForex,
    queryFn: fetchBankForex,
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
  });
  const snapshot = query.data?.snapshot;
  const rates = useMemo(() => snapshot?.rates ?? [], [snapshot]);
  const previous = query.data?.previous?.rates;
  const moves = useMemo(() => changes(rates, previous), [rates, previous]);
  const averages = useMemo(() => {
    const now = { buying: average(rates, "buying"), selling: average(rates, "selling") };
    // Only banks quoted in both snapshots, so a bank joining or leaving the feed is not a "change".
    const diff = (side: Side) => {
      const matched = averageChange(rates, previous, side);
      return matched ? matched.now - matched.then : null;
    };
    return { ...now, buyingChange: diff("buying"), sellingChange: diff("selling") };
  }, [rates, previous]);
  // Scrolls by itself, pausing while hovered; stays still for reduced motion.
  const autoplay = useRef(
    Autoplay({
      delay: 3000,
      stopOnInteraction: false,
      stopOnMouseEnter: true,
      playOnInit:
        typeof window === "undefined" ||
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    }),
  );
  const isToday =
    snapshot && dayFormat.format(new Date(snapshot.effective_at)) === dayFormat.format(new Date());

  return (
    <section
      id="daily-bank-forex"
      aria-labelledby="bank-forex-heading"
      className="mx-auto mt-8 max-w-6xl scroll-mt-24 px-4 sm:mt-12 sm:px-5"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
        <div>
          <h2
            id="bank-forex-heading"
            className="font-display text-2xl font-bold text-t-ink sm:text-4xl"
          >
            Daily Banks’ Forex Rates
          </h2>
          <p className="mt-2 text-sm text-t-muted">
            ETB per 1 USD
            {snapshot && (
              <>
                {" · "}
                {isToday ? "Today" : "Latest"},{" "}
                <time dateTime={snapshot.effective_at}>
                  {dateFormat.format(new Date(snapshot.effective_at))}
                </time>
              </>
            )}
          </p>
        </div>
        {rates.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <AverageChip
              label="Avg buying"
              value={averages.buying}
              change={averages.buyingChange}
            />
            <AverageChip
              label="Avg selling"
              value={averages.selling}
              change={averages.sellingChange}
            />
          </div>
        )}
        <button
          type="button"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-t-primary hover:underline disabled:opacity-50"
        >
          <RefreshCw
            className={cn("h-3.5 w-3.5", query.isFetching && "animate-spin")}
            aria-hidden
          />
          Refresh
        </button>
      </div>

      {query.isPending ? (
        <div
          role="status"
          aria-label="Loading bank forex rates"
          className="flex gap-4 overflow-hidden py-2"
        >
          {[0, 1, 2, 3].map((key) => (
            <div
              key={key}
              className="h-20 shrink-0 basis-[88%] animate-pulse rounded-2xl border border-t-border bg-t-surface sm:basis-[60%] md:basis-[45%] lg:basis-[32%]"
            />
          ))}
        </div>
      ) : !rates.length ? (
        <p role={query.isError ? "alert" : undefined} className="text-sm text-t-muted">
          {query.isError ? (
            <>
              Bank rates could not be loaded right now.{" "}
              <button
                type="button"
                onClick={() => void query.refetch()}
                className="font-semibold text-t-primary hover:underline"
              >
                Try again
              </button>
            </>
          ) : (
            "Bank forex rates will appear here when published."
          )}
        </p>
      ) : (
        <Carousel
          opts={{ align: "start", loop: true }}
          plugins={[autoplay.current]}
          aria-label="Bank exchange rates"
          className="cursor-grab touch-pan-y active:cursor-grabbing"
        >
          <CarouselContent className="-ml-4 py-2">
            {rates.map((rate) => (
              <CarouselItem
                key={rate.bank}
                className="basis-[88%] px-4 sm:basis-[60%] md:basis-[45%] lg:basis-[33.3%]"
              >
                <BankCard rate={rate} change={moves.get(rate.bank)} />
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="-left-3 hidden border-t-border bg-t-surface text-t-ink sm:flex" />
          <CarouselNext className="-right-3 hidden border-t-border bg-t-surface text-t-ink sm:flex" />
        </Carousel>
      )}

      {snapshot && query.isError && (
        <p className="mt-3 text-xs text-t-muted">
          Could not refresh; showing the last rates loaded.
        </p>
      )}
    </section>
  );
}

function BankCard({ rate, change }: { rate: BankForexRate; change: Change | undefined }) {
  return (
    <article className="flex h-full items-center gap-3 rounded-2xl border border-t-border bg-t-surface p-3 transition-colors duration-200 hover:border-t-primary/40 sm:p-4">
      <BankLogo bank={rate.bank} />
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-bold text-t-ink">{rate.bank}</h3>
        <p className="text-[11px] font-medium text-t-muted">USD / ETB</p>
      </div>
      <dl className="flex shrink-0 items-start gap-4 text-right">
        <RateStat label="Buying" value={rate.buying} change={change?.buying ?? null} />
        <RateStat label="Selling" value={rate.selling} change={change?.selling ?? null} />
      </dl>
    </article>
  );
}

function RateStat({
  label,
  value,
  change,
}: {
  label: string;
  value: number | null;
  change: number | null;
}) {
  return (
    <div className="flex flex-col items-end">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-t-muted">{label}</dt>
      <dd className="text-base font-bold tabular-nums leading-tight text-t-ink">
        {formatRate(value)}
      </dd>
      <dd>
        <Trend change={change} />
      </dd>
    </div>
  );
}

/** ▲ green when a rate rose since the last snapshot, ▼ red when it fell. */
function Trend({ change }: { change: number | null }) {
  if (change === null) return <span className="text-[11px] text-t-muted">—</span>;
  const flat = Math.abs(change) < 0.005;
  const up = change > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums",
        flat
          ? "text-t-muted"
          : up
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-rose-600 dark:text-rose-400",
      )}
    >
      {!flat && <Icon className="h-3 w-3" aria-hidden />}
      <span className="sr-only">{flat ? "Unchanged" : up ? "Up" : "Down"} </span>
      {flat ? "0.00" : `${up ? "+" : "−"}${rateFormat.format(Math.abs(change))}`}
    </span>
  );
}

function AverageChip({
  label,
  value,
  change,
}: {
  label: string;
  value: number | null;
  change: number | null;
}) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-t-border bg-t-surface px-3 py-1.5 text-xs">
      <span className="text-t-muted">{label}</span>
      <span className="font-bold tabular-nums text-t-ink">{formatRate(value)}</span>
      <Trend change={change} />
    </span>
  );
}
