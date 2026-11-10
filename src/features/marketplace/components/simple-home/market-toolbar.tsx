import type { ReactNode } from "react";

import type { CategoryId } from "@/features/marketplace/types/commodity";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";
import { CategoryBadge, CategoryGlyph } from "@/features/marketplace/components/category-icon";

export type ToolbarCategory = { id: CategoryId; name: string; count: number };

/**
 * A row of category pills (with how many listings each has). Search lives in the
 * site header. The row scrolls sideways on small screens instead of wrapping.
 */
export function MarketToolbar({
  categories,
  allCount,
  active,
  onCategoryChange,
  actions,
  plain = false,
}: {
  categories: ToolbarCategory[];
  allCount: number;
  active: CategoryId | "all";
  onCategoryChange: (category: CategoryId | "all") => void;
  /** Extra controls at the end of the row, e.g. a Filters button. */
  actions?: ReactNode;
  /** No card around it: the pills sit straight on the page. */
  plain?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <div
      className={
        plain
          ? undefined
          : "rounded-3xl border border-t-border bg-t-surface p-3 shadow-[var(--ank-elev)] sm:p-4"
      }
    >
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <div
            role="group"
            aria-label={t("market.categories")}
            className="-mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <CategoryChip
              active={active === "all"}
              onClick={() => onCategoryChange("all")}
              label={t("market.all")}
              count={allCount}
            />
            {categories.map((c) => (
              <CategoryChip
                key={c.id}
                active={active === c.id}
                onClick={() => onCategoryChange(c.id)}
                icon={c.id}
                label={c.name}
                count={c.count}
              />
            ))}
          </div>
          {/* Hints that the row scrolls when it overflows. */}
          <div
            className={cn(
              "pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l to-transparent",
              plain ? "from-t-bg" : "from-t-surface",
            )}
            aria-hidden
          />
        </div>
        {actions}
      </div>
    </div>
  );
}

function CategoryChip({
  active,
  onClick,
  icon,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  /** Left out for "All", which needs no picture. */
  icon?: CategoryId;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-12 shrink-0 snap-start items-center gap-2.5 rounded-full border pr-4 text-[15px] font-medium transition-all",
        icon ? "pl-2" : "pl-5",
        active
          ? "border-t-primary bg-t-primary text-white shadow-md"
          : "border-t-border bg-t-surface text-t-ink hover:border-t-primary hover:bg-t-soft/60",
      )}
    >
      {icon &&
        (active ? (
          <span
            className="grid h-8 w-8 place-items-center rounded-full bg-white/20 text-lg"
            aria-hidden
          >
            <CategoryGlyph id={icon} />
          </span>
        ) : (
          <CategoryBadge id={icon} className="h-8 w-8 text-lg" />
        ))}
      {label}
      <span
        className={cn(
          "rounded-full px-2 py-0.5 text-xs tabular-nums",
          active ? "bg-white/20 text-white" : "bg-t-bg text-t-muted",
        )}
      >
        {count}
      </span>
    </button>
  );
}
