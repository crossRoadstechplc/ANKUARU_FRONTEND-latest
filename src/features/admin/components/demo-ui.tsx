import { useId, type ReactNode } from "react";

import { PERIODS, type PeriodDays } from "@/features/admin/demo/demo-insights";
import { cn } from "@/shared/lib/utils";

/** Inputs and selects in the admin console's form style. */
export const inputClass =
  "h-10 w-full rounded-lg border border-t-border bg-t-surface px-3 text-sm text-t-ink outline-none focus-visible:ring-2 focus-visible:ring-t-primary disabled:opacity-60";

/** A labelled form control; `children` receives the id to put on the control. */
export function Field({
  label,
  hint,
  error,
  className,
  children,
}: {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  className?: string;
  children: (id: string, describedBy: string | undefined) => ReactNode;
}) {
  const id = useId();
  const hintId = hint || error ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-t-ink">
        {label}
      </label>
      {children(id, hintId)}
      {(error || hint) && (
        <p
          id={hintId}
          className={cn("mt-1 text-xs", error ? "font-medium text-red-700" : "text-t-muted")}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

/** The time range for analytics and trends, as a segmented control. */
export function PeriodPicker({
  value,
  onChange,
}: {
  value: PeriodDays;
  onChange: (days: PeriodDays) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Time range"
      className="inline-flex rounded-lg border border-t-border bg-t-surface p-0.5"
    >
      {PERIODS.map((period) => (
        <button
          key={period.days}
          type="button"
          aria-pressed={value === period.days}
          onClick={() => onChange(period.days)}
          className={cn(
            "rounded-md px-3 py-1.5 text-xs font-semibold",
            value === period.days ? "bg-t-primary text-white" : "text-t-muted hover:text-t-ink",
          )}
        >
          {period.label}
        </button>
      ))}
    </div>
  );
}

/** A success message after an action, announced to screen readers. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      aria-live="polite"
      className="mb-4 text-sm font-semibold text-t-success empty:hidden"
    >
      {children}
    </p>
  );
}

/** A status pill for offers, posts and resources. */
export function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold",
        (status === "Active" || status === "Published") && "bg-t-success/15 text-t-success",
        status === "Pending Review" && "bg-blue-100 text-blue-800",
        status === "Rejected" && "bg-red-50 text-red-700",
        (status === "Closed" || status === "Draft") && "bg-t-bg text-t-muted",
      )}
    >
      {status}
    </span>
  );
}

/** Buy or sell, as a small tag. */
export function IntentPill({ intent }: { intent: "buy" | "sell" }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
        intent === "buy" ? "bg-blue-100 text-blue-800" : "bg-emerald-100 text-emerald-900",
      )}
    >
      {intent === "buy" ? "Inquiry" : "Offer"}
    </span>
  );
}
