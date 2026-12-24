import { ArrowDown, ArrowUp, Equal } from "lucide-react";

import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/**
 * A price change as a pill: red with ↑ when dearer, green with ↓ when cheaper,
 * grey "= 0%" when unchanged; nothing when there is no earlier price. The
 * arrow carries the meaning too, not only the colour.
 */
export function ChangePill({
  change,
  since,
  className,
}: {
  change: number | null;
  /** "since 15 Nov 2026", for the full text read out and shown on hover. */
  since?: string;
  className?: string;
}) {
  const { t } = useLanguage();
  if (change === null) return null;
  const pct = Math.abs(change).toFixed(1);
  const flat = Math.abs(change) < 0.05;
  const full = flat
    ? t("cprice.noChange")
    : t(change > 0 ? "cprice.up" : "cprice.down", { pct, since: since ?? "" }).trim();
  const Icon = flat ? Equal : change > 0 ? ArrowUp : ArrowDown;
  return (
    <span
      title={full}
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums",
        flat
          ? "bg-t-bg text-t-muted ring-1 ring-inset ring-t-border"
          : change > 0
            ? "bg-red-50 text-red-800 dark:bg-red-500/15 dark:text-red-300"
            : "bg-green-50 text-green-800 dark:bg-green-500/15 dark:text-green-300",
        className,
      )}
    >
      <Icon className="h-3 w-3" aria-hidden />
      <span aria-hidden>{flat ? "0%" : `${pct}%`}</span>
      <span className="sr-only">{full}</span>
    </span>
  );
}
