import { Link } from "@tanstack/react-router";

import type { BoardItem } from "@/features/prices/api/prices.api";
import { GroupIcon } from "@/features/prices/components/group-icon";
import {
  localName,
  percentChange,
  unitKey,
  type useCurrency,
} from "@/features/prices/lib/price-display";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/** "At a glance": a few headline prices as cards above the full list. */
export function PriceGlance({
  items,
  money,
}: {
  items: BoardItem[];
  money: ReturnType<typeof useCurrency>;
}) {
  const { t, language } = useLanguage();
  if (items.length < 2) return null;
  return (
    <section aria-labelledby="price-glance" className="mt-6">
      <h2 id="price-glance" className="text-sm font-semibold text-t-ink">
        {t("cprice.glance")}
      </h2>
      <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {items.map((item) => {
          const change = percentChange(item.previous?.price, item.latest!.price);
          return (
            <li
              key={item.id}
              className="relative rounded-xl border border-t-border bg-t-surface p-3 transition-colors hover:border-t-primary/50"
            >
              <p className="flex items-center gap-1.5 text-xs text-t-muted">
                <GroupIcon group={item.group_id} className="h-3.5 w-3.5 shrink-0" />
                <Link
                  to="/prices/$itemId"
                  params={{ itemId: item.id }}
                  className="truncate font-medium text-t-ink after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-t-primary"
                >
                  {localName(item, language)}
                </Link>
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-t-ink">
                {money.format(item.latest!.price)}
              </p>
              <p className="flex flex-wrap items-baseline justify-between gap-x-2 text-xs text-t-muted">
                <span>{t(unitKey(item.unit))}</span>
                {change !== null && change !== 0 && (
                  <span
                    className={cn(
                      "font-medium tabular-nums",
                      change > 0
                        ? "text-orange-800 dark:text-orange-300"
                        : "text-blue-800 dark:text-blue-300",
                    )}
                  >
                    {change > 0 ? "▲" : "▼"} {Math.abs(change).toFixed(1)}%
                  </span>
                )}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
