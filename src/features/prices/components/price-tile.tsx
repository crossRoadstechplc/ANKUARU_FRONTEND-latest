import { Link } from "@tanstack/react-router";
import { BadgeCheck } from "lucide-react";
import type React from "react";

import type { BoardItem } from "@/features/prices/api/prices.api";
import { ChangePill } from "@/features/prices/components/change-pill";
import { ItemImage } from "@/features/prices/components/item-image";
import {
  formatEtb,
  localName,
  percentChange,
  unitKey,
  type useCurrency,
} from "@/features/prices/lib/price-display";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * One price as a compact card, like the forex cards: group badge, name and
 * unit, price and change. The whole card opens the item's page. Used on the
 * Prices page grid and the home page carousel.
 */
export function PriceTile({
  item,
  money,
  markNational = false,
  action,
}: {
  item: BoardItem;
  money: ReturnType<typeof useCurrency>;
  /** Say "National" on a card whose price is the national one (when the list mixes both). */
  markNational?: boolean;
  /** Something clickable at the card's end (above the card's link), e.g. a favourite star. */
  action?: React.ReactNode;
}) {
  const { t, language } = useLanguage();
  const latest = item.latest!;
  const change = percentChange(item.previous?.price, latest.price);
  return (
    <article className="relative flex h-full items-center gap-3 rounded-2xl border border-t-border bg-t-surface p-3 shadow-[var(--ank-elev)] transition-[border-color,box-shadow] duration-300 hover:border-t-primary/40 hover:shadow-[var(--ank-elev-hover)]">
      <ItemImage src={item.image_url} group={item.group_id} className="h-12 w-12 rounded-xl" />
      <div className="min-w-0 flex-1">
        <h3 className="flex items-center gap-1 text-sm font-bold leading-snug text-t-ink">
          {/* A drag of a carousel does not count as a click. */}
          <Link
            to="/prices/$itemId"
            params={{ itemId: item.id }}
            className="truncate after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-t-primary"
          >
            {localName(item, language)}
          </Link>
          {latest.kind === "official" && (
            <span
              role="img"
              aria-label={t("cprice.official")}
              title={t("cprice.officialHint")}
              className="relative z-10 shrink-0"
            >
              <BadgeCheck className="h-3.5 w-3.5 text-blue-700 dark:text-blue-300" aria-hidden />
            </span>
          )}
        </h3>
        <p className="truncate text-xs text-t-muted">
          {t(unitKey(item.unit))}
          {markNational && item.from_national && ` · ${t("cprice.national")}`}
          {item.stale && (
            <span
              className="font-medium text-amber-800 dark:text-amber-300"
              title={t("cprice.stale")}
            >
              {" "}
              · {t("cprice.outdated")}
            </span>
          )}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-base font-bold tabular-nums leading-tight text-t-ink">
          {money.format(latest.price)}
        </p>
        {money.rate && (
          <p className="text-[11px] tabular-nums text-t-muted">{formatEtb(latest.price)}</p>
        )}
        <ChangePill change={change} className="mt-0.5" />
      </div>
      {action && <div className="relative z-10 shrink-0">{action}</div>}
    </article>
  );
}
