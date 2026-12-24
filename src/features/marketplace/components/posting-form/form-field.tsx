import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

export const fieldClass =
  "w-full min-h-11 rounded-lg border border-t-border bg-t-surface px-3 py-2 text-sm text-t-ink outline-none transition placeholder:text-t-muted/70 hover:border-t-ink/30 focus:border-t-primary focus:ring-4 focus:ring-t-primary/10 disabled:cursor-not-allowed disabled:bg-t-bg disabled:text-t-muted aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500/10";

/** A labelled field: "Required" fields get a marker, optional ones a quiet tag. */
export function FormField({
  label,
  hint,
  help,
  required = false,
  className,
  children,
}: {
  label: string;
  /** Shown beside the label, e.g. "Optional". */
  hint?: string | undefined;
  /** A line of guidance under the field. */
  help?: string | undefined;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-t-ink">
          {label}
          {required && (
            <span className="ml-0.5 text-red-600" aria-hidden>
              *
            </span>
          )}
        </span>
        {hint && <span className="text-xs text-t-muted">{hint}</span>}
      </span>
      <span className="mt-1.5 block">{children}</span>
      {help && <span className="mt-1.5 block text-xs leading-5 text-t-muted">{help}</span>}
    </label>
  );
}

/** A step's heading. */
export function StepHeader({ title }: { title: string }) {
  return (
    <div className="mb-5">
      <h3 className="font-display text-lg font-semibold text-t-ink">{title}</h3>
    </div>
  );
}

/** A titled group of fields inside a step. */
export function FormSection({
  title,
  description,
  children,
  level = 4,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  /** The heading level: one below the heading it sits under (a dialog title is h2, so 3). */
  level?: 3 | 4;
}) {
  const Heading = level === 3 ? "h3" : "h4";
  return (
    <section className="space-y-4 border-t border-t-border pt-5 first:border-t-0 first:pt-0">
      <div>
        <Heading className="text-sm font-semibold text-t-ink">{title}</Heading>
        {description && <p className="mt-0.5 text-xs leading-5 text-t-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}
