import { useSession } from "@/features/auth/hooks/use-session";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { fetchBankForex, type BankForexRate } from "@/features/marketplace/api/forex.api";
import {
  average,
  averageChange,
  BankLogo,
  changes,
  formatRate,
} from "@/features/marketplace/components/simple-home/home-bank-forex";
import { queryKeys } from "@/shared/api/query-keys";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";

/** Flags for the currencies the feed can carry; unknown ones show their code. */
const FLAGS: Record<string, string> = {
  USD: "🇺🇸",
  EUR: "🇪🇺",
  GBP: "🇬🇧",
  CNY: "🇨🇳",
  AED: "🇦🇪",
  SAR: "🇸🇦",
  JPY: "🇯🇵",
  CHF: "🇨🇭",
  KES: "🇰🇪",
};

/** Short names for banks better known by their initials. */
const SHORT_BANK_NAMES: [RegExp, string][] = [[/commercial bank of ethiopia/i, "CBE"]];
const bankName = (bank: string) =>
  SHORT_BANK_NAMES.find(([pattern]) => pattern.test(bank))?.[1] ?? bank;

const updatedFormat = new Intl.DateTimeFormat("en", {
  timeZone: "Africa/Addis_Ababa",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/** Pixels per second the ticker drifts by itself. */
const TICKER_SPEED = 28;

type Quote = { buying: number | null; selling: number | null };

/** Percentage move of one rate; null when either value is missing. */
const sidePercent = (now: number | null, then: number | null | undefined) =>
  now === null || then === null || then === undefined || then === 0
    ? null
    : ((now - then) / then) * 100;

/**
 * Percentage move since the previous update, comparing like with like: each side
 * (buying, selling) only when it is quoted in both updates, then the mean of the
 * sides that can be compared. Null when neither side can be compared.
 */
function percentChange(now: Quote, then: Quote | null | undefined) {
  if (!then) return null;
  const moves = [
    sidePercent(now.buying, then.buying),
    sidePercent(now.selling, then.selling),
  ].filter((value): value is number => value !== null);
  return moves.length ? moves.reduce((sum, value) => sum + value, 0) / moves.length : null;
}

/** The pair's move: average rates of the banks quoted in both updates, side by side. */
function pairChange(rates: BankForexRate[], previous: BankForexRate[] | undefined) {
  const side = (name: "buying" | "selling") => {
    const matched = averageChange(rates, previous, name);
    return matched ? sidePercent(matched.now, matched.then) : null;
  };
  const moves = [side("buying"), side("selling")].filter(
    (value): value is number => value !== null,
  );
  return moves.length ? moves.reduce((sum, value) => sum + value, 0) / moves.length : null;
}

/**
 * The move since the previous update, styled like a trading screen: a solid green
 * ▲ pill when up, a solid red ▼ pill when down, a plain grey "0.00%" when
 * unchanged. Nothing at all when there is no earlier rate to compare with.
 */
function ChangeBadge({ value }: { value: number | null }) {
  if (value === null) return null;
  const flat = Math.abs(value) < 0.005;
  const up = !flat && value > 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-bold tabular-nums leading-none sm:text-xs",
        flat
          ? "bg-slate-500/70 text-white"
          : up
            ? "bg-[#16a34a] text-white"
            : "bg-[#dc2626] text-white",
      )}
    >
      {!flat && (
        <span aria-hidden className="text-[10px]">
          {up ? "▲" : "▼"}
        </span>
      )}
      {flat ? "0.00%" : `${up ? "+" : "−"}${Math.abs(value).toFixed(2)}%`}
      <span className="sr-only">{flat ? " unchanged" : up ? " up" : " down"}</span>
    </span>
  );
}

/** One side of a rate in the ticker; left out when the bank does not quote it. */
function TickerQuote({ label, value }: { label: string; value: number | null }) {
  if (value === null) return null;
  return (
    <>
      <span className="text-white/40" aria-hidden>
        ·
      </span>
      <span className="text-white/70">{label}</span>
      <span className="font-semibold tabular-nums">{formatRate(value)}</span>
    </>
  );
}

type TickerItem = {
  key: string;
  icon: ReactNode;
  label: string;
  buying: number | null;
  selling: number | null;
  change: number | null;
};

/**
 * Exchange rates beneath the header: each currency (flag, pair, average buying and
 * selling, change since the previous update) and then each bank's rate. It drifts
 * slowly, pauses on hover or touch, can be swiped, and opens bank-by-bank rates.
 */
export function ForexTicker() {
  // Rates are for signed-in traders; the API refuses visitors.
  const signedIn = useSession().status === "signed-in";
  const query = useQuery({
    queryKey: queryKeys.bankForex,
    queryFn: fetchBankForex,
    enabled: signedIn,
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
  });
  const [open, setOpen] = useState(false);
  const data = query.data;
  const snapshot = data?.snapshot;
  const rates = useMemo(() => snapshot?.rates ?? [], [snapshot]);
  const previous = data?.previous?.rates;
  const pair = data ? `${data.base_currency}/${data.quote_currency}` : "USD/ETB";
  const base = data?.base_currency ?? "USD";

  const items = useMemo<TickerItem[]>(() => {
    if (!rates.length) return [];
    const before = new Map((previous ?? []).map((rate) => [rate.bank, rate]));
    const now = { buying: average(rates, "buying"), selling: average(rates, "selling") };
    return [
      {
        key: `pair-${pair}`,
        icon: (
          <span aria-hidden className="text-base leading-none">
            {FLAGS[base] ?? base}
          </span>
        ),
        label: pair,
        ...now,
        change: pairChange(rates, previous),
      },
      ...rates.map((rate: BankForexRate) => ({
        key: rate.bank,
        icon: <BankLogo bank={rate.bank} className="h-5 w-5 border-0 text-[8px]" />,
        label: bankName(rate.bank),
        buying: rate.buying,
        selling: rate.selling,
        change: percentChange(rate, before.get(rate.bank) ?? null),
      })),
    ];
  }, [rates, previous, pair, base]);

  const updated = snapshot ? updatedFormat.format(new Date(snapshot.effective_at)) : null;

  // Always the same height, so the hero below can sit exactly under it.
  return (
    <div className="flex h-9 items-stretch border-t border-white/10 bg-t-deep text-xs text-white sm:text-[13px]">
      {!query.isPending && !items.length ? (
        <p className="flex flex-1 items-center px-4 text-white/70">
          Exchange rates are not available right now.
        </p>
      ) : query.isPending ? (
        <div className="flex flex-1 items-center gap-6 overflow-hidden px-4" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-3 w-48 shrink-0 animate-pulse rounded bg-white/15" />
          ))}
        </div>
      ) : (
        <TickerTrack label={`${pair} exchange rates`}>
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded px-3 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white"
            >
              {item.icon}
              <span className="font-semibold">{item.label}</span>
              <TickerQuote label="Buy" value={item.buying} />
              <TickerQuote label="Sell" value={item.selling} />
              {item.change !== null && (
                <span className="text-white/40" aria-hidden>
                  ·
                </span>
              )}
              <ChangeBadge value={item.change} />
            </button>
          ))}
        </TickerTrack>
      )}

      <BankRatesDialog
        open={open}
        onOpenChange={setOpen}
        pair={pair}
        rates={rates}
        previous={previous}
        source={snapshot?.source ?? ""}
        updated={updated}
        effectiveAt={snapshot?.effective_at ?? ""}
      />
    </div>
  );
}

/**
 * A horizontally scrollable strip that drifts by itself (twice the content, so it
 * loops seamlessly). Hover, touch, focus or a swipe pause it; reduced motion keeps it still.
 */
function TickerTrack({ label, children }: { label: string; children: ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const paused = useRef(false);

  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let last = performance.now();
    let carry = 0;
    const step = (time: number) => {
      const elapsed = Math.min(time - last, 100);
      last = time;
      if (!paused.current) {
        carry += (TICKER_SPEED * elapsed) / 1000;
        const whole = Math.floor(carry);
        if (whole > 0) {
          carry -= whole;
          element.scrollLeft += whole;
          // The second copy starts where the first began: jump back unnoticed.
          const half = element.scrollWidth / 2;
          if (element.scrollLeft >= half) element.scrollLeft -= half;
        }
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);

  const pause = () => (paused.current = true);
  const resume = () => (paused.current = false);

  return (
    <div
      ref={scroller}
      role="region"
      aria-label={label}
      className="flex min-w-0 flex-1 items-center overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      onPointerEnter={pause}
      onPointerLeave={resume}
      onTouchStart={pause}
      onTouchEnd={() => window.setTimeout(resume, 2500)}
      onFocus={pause}
      onBlur={resume}
    >
      <div className="flex items-center">{children}</div>
      {/* The copy that makes the loop seamless; hidden from screen readers and tab order. */}
      <div className="flex items-center" aria-hidden inert>
        {children}
      </div>
    </div>
  );
}

/** Every bank's buying and selling rate for the pair, with the change since the last update. */
function BankRatesDialog({
  open,
  onOpenChange,
  pair,
  rates,
  previous,
  source,
  updated,
  effectiveAt,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pair: string;
  rates: BankForexRate[];
  previous: BankForexRate[] | undefined;
  source: string;
  updated: string | null;
  effectiveAt: string;
}) {
  const moves = useMemo(() => changes(rates, previous), [rates, previous]);
  const before = useMemo(() => new Map((previous ?? []).map((r) => [r.bank, r])), [previous]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border-t-border bg-t-surface p-0 font-sans text-t-ink">
        <div className="border-b border-t-border p-5 sm:p-6">
          <DialogTitle className="font-display text-xl font-bold">{pair} · Bank rates</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-t-muted">
            ETB per 1 {pair.split("/")[0]}. Source: <strong>{source}</strong>
            {updated && (
              <>
                {" · Updated "}
                <time dateTime={effectiveAt}>{updated}</time>
              </>
            )}
          </DialogDescription>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-t-bg text-left text-xs uppercase tracking-wide text-t-muted">
            <tr>
              <th className="px-5 py-2.5 font-semibold sm:px-6">Bank</th>
              <th className="px-3 py-2.5 text-right font-semibold">Buying</th>
              <th className="px-3 py-2.5 text-right font-semibold">Selling</th>
              <th className="px-5 py-2.5 text-right font-semibold sm:px-6">Change</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-t-border">
            {rates.map((rate) => {
              const move = moves.get(rate.bank);
              const change = percentChange(rate, before.get(rate.bank) ?? null);
              return (
                <tr key={rate.bank}>
                  <td className="px-5 py-3 sm:px-6">
                    <span className="flex items-center gap-2.5">
                      <BankLogo bank={rate.bank} className="h-8 w-8" />
                      <span className="font-medium" title={rate.bank}>
                        {bankName(rate.bank)}
                      </span>
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums">
                    <DialogRate value={rate.buying} />
                    <Delta value={move?.buying ?? null} />
                  </td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums">
                    <DialogRate value={rate.selling} />
                    <Delta value={move?.selling ?? null} />
                  </td>
                  <td className="px-5 py-3 text-right sm:px-6">
                    {change === null ? (
                      <span className="text-xs text-t-muted">New</span>
                    ) : (
                      <ChangeBadge value={change} />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DialogContent>
    </Dialog>
  );
}

/** A rate in the bank table; a quiet note instead of a dash when the bank does not quote it. */
function DialogRate({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs font-normal text-t-muted">Not quoted</span>;
  return <>{formatRate(value)}</>;
}

/** The birr change under a rate: green up, red down. */
function Delta({ value }: { value: number | null }) {
  if (value === null || Math.abs(value) < 0.005) return null;
  return (
    <span
      className={cn(
        "block text-[11px] font-medium",
        value > 0 ? "text-[#16a34a]" : "text-[#dc2626]",
      )}
    >
      {value > 0 ? "▲" : "▼"} {Math.abs(value).toFixed(2)}
    </span>
  );
}
