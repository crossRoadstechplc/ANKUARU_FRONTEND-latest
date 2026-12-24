import { Link } from "@tanstack/react-router";
import { BadgeCheck, ChevronRight } from "lucide-react";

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

/**
 * One item on the board: name, unit, price, change and trend. Dates and
 * sources are on the item's own page, which the whole row opens.
 */
export function PriceRow({ item, money, city }: { item: BoardItem; money: Money; city: string }) {
  const { t, language } = useLanguage();
  const latest = item.latest!;
  const change = percentChange(item.previous?.price, latest.price);
  const since = item.previous
    ? t("cprice.since", { date: formatDay(item.previous.observed_on) })
    : "";

  return (
    <li className="group relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-t-bg/60 sm:gap-4 sm:px-5">
      <div className="min-w-0 flex-1">
        <h3 className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-medium text-t-ink">
          <Link
            to="/prices/$itemId"
            params={{ itemId: item.id }}
            className="after:absolute after:inset-0 group-hover:text-t-primary focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-t-primary"
          >
            {localName(item, language)}
          </Link>
          {latest.kind === "official" && (
            <span role="img" aria-label={t("cprice.official")} title={t("cprice.officialHint")}>
              <BadgeCheck className="h-4 w-4 text-blue-700 dark:text-blue-300" aria-hidden />
            </span>
          )}
        </h3>
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-t-muted">
          <span>{t(unitKey(item.unit))}</span>
          {item.from_national && (
            <span title={t("cprice.fromNational", { city })}>· {t("cprice.national")}</span>
          )}
          {item.stale && (
            <span
              className="font-medium text-amber-800 dark:text-amber-300"
              title={t("cprice.stale")}
            >
              · {t("cprice.outdated")}
            </span>
          )}
        </p>
      </div>

      <div className="hidden sm:block" aria-hidden>
        <Sparkline points={item.history.map((point) => point.price)} />
      </div>

      <div className="min-w-[6.5rem] text-right">
        <p className="font-semibold tabular-nums text-t-ink">{money.format(latest.price)}</p>
        <p className="text-xs tabular-nums">
          {money.rate ? (
            <span className="text-t-muted">{formatEtb(latest.price)}</span>
          ) : change !== null && change !== 0 ? (
            <ChangeText change={change} since={since} />
          ) : (
            <span className="text-t-muted">—</span>
          )}
        </p>
        {money.rate && change !== null && change !== 0 && (
          <p className="text-xs tabular-nums">
            <ChangeText change={change} since={since} />
          </p>
        )}
      </div>
      <ChevronRight
        className="hidden h-4 w-4 shrink-0 text-t-muted transition-transform group-hover:translate-x-0.5 sm:block"
        aria-hidden
      />
    </li>
  );
}

/** "▲ 1.9%", with the full "Up 1.9% since 15 Nov 2026" for screen readers and on hover. */
function ChangeText({ change, since }: { change: number; since: string }) {
  const { t } = useLanguage();
  const pct = Math.abs(change).toFixed(1);
  const full = t(change > 0 ? "cprice.up" : "cprice.down", { pct, since });
  return (
    <span
      title={full}
      className={cn(
        "font-medium",
        change > 0 ? "text-orange-800 dark:text-orange-300" : "text-blue-800 dark:text-blue-300",
      )}
    >
      <span aria-hidden>
        {change > 0 ? "▲" : "▼"} {pct}%
      </span>
      <span className="sr-only">{full}</span>
    </span>
  );
}
