import type { ReactNode } from "react";

export const fieldClass =
  "w-full min-h-12 rounded-xl border border-t-border bg-t-surface px-3 py-2.5 text-base font-medium outline-none focus:ring-2 focus:ring-t-primary";

export function FormField({
  label,
  hint,
  children,
}: {
  label: string;
  /** Shown beside the label, e.g. "Optional". */
  hint?: string | undefined;
  children: ReactNode;
}) {
  return (
    <label className="block text-xs font-semibold uppercase tracking-wide text-t-muted">
      {label}
      {hint && <span className="ml-1.5 font-medium normal-case tracking-normal">({hint})</span>}
      <div className="mt-1.5 normal-case tracking-normal text-t-ink">{children}</div>
    </label>
  );
}
