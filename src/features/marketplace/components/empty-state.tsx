import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

type EmptyStateProps = {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  title = "No coffee lots match your search",
  description = "Try a different origin, grade, processing method, or supplier.",
  actionLabel = "Clear filters",
  onAction,
}: EmptyStateProps) {
  return (
    <div className="rounded-2xl bg-t-surface p-8 text-center ring-1 ring-t-border sm:p-10">
      <p className="font-display text-xl font-bold text-t-primary">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-t-ink/65">{description}</p>
      {onAction && (
        <button
          type="button"
          onClick={onAction}
          className="ank-btn mt-5 rounded-xl bg-t-cta px-5 py-2.5 text-sm font-bold text-t-surface"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

type EmptyHintProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  /** One clear next step, e.g. a Link or button. */
  action?: ReactNode;
  className?: string;
};

/** Explains what will appear in an empty section and offers the next step. */
export function EmptyHint({ icon: Icon, title, description, action, className }: EmptyHintProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-xl border border-dashed border-t-border px-5 py-8 text-center",
        className,
      )}
    >
      <span className="grid h-11 w-11 place-items-center rounded-full bg-t-primary/10 text-t-primary">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-3 font-semibold text-t-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm leading-6 text-t-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Shared look for an EmptyHint action link or button. */
export const emptyHintActionClass =
  "ank-btn inline-flex min-h-11 items-center rounded-xl bg-t-primary px-5 text-sm font-bold text-white";
