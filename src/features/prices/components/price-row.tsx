import { Link } from "@tanstack/react-router";
import { AlertTriangle, BadgeCheck, ExternalLink, TrendingDown, TrendingUp } from "lucide-react";

import type { BoardItem } from "@/features/prices/api/prices.api";
import { Sparkline } from "@/features/prices/components/sparkline";
import {
  formatDay,
  formatEtb,
  localName,
  percentChange,
  unitKey,
  type useCurrency,
} from "@/features/prices/lib/price-display";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

type Money = ReturnType<typeof useCurrency>;

/** One item on the board: name and unit, its trend, the price and where it came from. */
export function PriceRow({ item, money, city }: { item: BoardItem; money: Money; city: string }) {
  const { t, language } = useLanguage();
  const latest = item.latest!;
  const change = percentChange(item.previous?.price, latest.price);
  const name = localName(item, language);
  const since = item.previous
    ? t("cprice.since", { date: formatDay(item.previous.observed_on) })
    : "";

  return (
    <li className="relative grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 px-4 py-4 transition-colors hover:bg-t-bg/60 sm:grid-cols-[minmax(0,1fr)_auto_minmax(10rem,auto)] sm:items-center sm:px-5">
      <div className="min-w-0">
        <h3 className="font-semibold text-t-ink">
          {/* The whole row opens the item's history; the source link sits above it. */}
          <Link
            to="/prices/$itemId"
            params={{ itemId: item.id }}
            className="after:absolute after:inset-0 hover:text-t-primary focus-visible:outline-none focus-visible:after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-t-primary"
          >
            {name}
          </Link>
        </h3>
        <p className="text-sm text-t-muted">
          {t(unitKey(item.unit))}
          {item.note ? ` · ${item.note}` : ""}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
          {latest.kind === "official" && (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-2 py-0.5 font-medium text-blue-800 dark:text-blue-300"
              title={t("cprice.officialHint")}
            >
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> {t("cprice.official")}
            </span>
          )}
          {item.stale && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 font-medium text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden /> {t("cprice.stale")}
            </span>
          )}
          {item.from_national && (
            <span className="text-t-muted">{t("cprice.fromNational", { city })}</span>
          )}
        </div>
      </div>

      <div className="hidden sm:block">
        <Sparkline points={item.history.map((point) => point.price)} />
      </div>

      <div className="row-span-2 text-right sm:row-span-1">
        <p className="text-lg font-semibold tabular-nums text-t-ink">
          {money.format(latest.price)}
        </p>
        {money.rate && (
          <p className="text-xs tabular-nums text-t-muted">{formatEtb(latest.price)}</p>
        )}
        {(latest.price_low !== null || latest.price_high !== null) && (
          <p className="text-xs tabular-nums text-t-muted">
            {t("cprice.range", {
              low: latest.price_low !== null ? money.format(latest.price_low) : "…",
              high: latest.price_high !== null ? money.format(latest.price_high) : "…",
            })}
          </p>
        )}
        {change !== null && (
          <p
            className={cn(
              "mt-0.5 inline-flex items-center gap-1 text-xs font-medium tabular-nums",
              change > 0
                ? "text-orange-800 dark:text-orange-300"
                : change < 0
                  ? "text-blue-800 dark:text-blue-300"
                  : "text-t-muted",
            )}
          >
            {change > 0 ? (
              <TrendingUp className="h-3.5 w-3.5" aria-hidden />
            ) : change < 0 ? (
              <TrendingDown className="h-3.5 w-3.5" aria-hidden />
            ) : null}
            {change === 0
              ? t("cprice.noChange")
              : t(change > 0 ? "cprice.up" : "cprice.down", {
                  pct: Math.abs(change).toFixed(1),
                  since,
                })}
          </p>
        )}
      </div>

      <p className="col-span-2 text-xs text-t-muted sm:col-span-3">
        {formatDay(latest.observed_on)} · {t("cprice.source")}:{" "}
        {latest.source_url ? (
          <a
            href={latest.source_url}
            target="_blank"
            rel="noreferrer noopener"
            className="relative z-10 inline-flex items-center gap-0.5 text-t-primary underline-offset-2 hover:underline"
          >
            {latest.source_name}
            <ExternalLink className="h-3 w-3" aria-hidden />
          </a>
        ) : (
          latest.source_name
        )}
      </p>
    </li>
  );
}
