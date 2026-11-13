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
  size = "regular",
  hideAll = false,
  centered = false,
}: {
  categories: ToolbarCategory[];
  allCount: number;
  active: CategoryId | "all";
  onCategoryChange: (category: CategoryId | "all") => void;
  /** Extra controls at the end of the row, e.g. a Filters button. */
  actions?: ReactNode;
  /** No card around it: the pills sit straight on the page. */
  plain?: boolean;
  /** `compact`: smaller chips with quiet counts, for under other controls. */
  size?: "regular" | "compact";
  /** Leave out the "All" pill, so a commodity must be picked. */
  hideAll?: boolean;
  /** Centre the pills when they fit; they still scroll from the start when they don't. */
  centered?: boolean;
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
            className={cn(
              "-mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
              centered && "justify-center-safe",
            )}
          >
            {!hideAll && (
              <CategoryChip
                active={active === "all"}
                onClick={() => onCategoryChange("all")}
                label={t("market.all")}
                count={allCount}
                compact={size === "compact"}
              />
            )}
            {categories.map((c) => (
              <CategoryChip
                key={c.id}
                active={active === c.id}
                onClick={() => onCategoryChange(c.id)}
                icon={c.id}
                label={c.name}
                count={c.count}
                compact={size === "compact"}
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
  compact = false,
}: {
  active: boolean;
  onClick: () => void;
  /** Left out for "All", which needs no picture. */
  icon?: CategoryId;
  label: string;
  count: number;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <button
        type="button"
        aria-pressed={active}
        onClick={onClick}
        className={cn(
          "inline-flex h-10 shrink-0 snap-start items-center gap-2 rounded-full border pr-3.5 text-sm font-medium transition-colors",
          icon ? "pl-1.5" : "pl-4",
          active
            ? "border-t-primary bg-t-primary text-white shadow-sm"
            : "border-t-border bg-t-surface text-t-ink hover:border-t-primary",
        )}
      >
        {icon &&
          (active ? (
            <span className="grid h-7 w-7 place-items-center rounded-full bg-white/20" aria-hidden>
              <CategoryGlyph id={icon} />
            </span>
          ) : (
            <CategoryBadge id={icon} className="h-7 w-7 text-base" />
          ))}
        {label}
        <span className={cn("text-xs tabular-nums", active ? "text-white/80" : "text-t-muted")}>
          {count}
        </span>
      </button>
    );
  }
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
