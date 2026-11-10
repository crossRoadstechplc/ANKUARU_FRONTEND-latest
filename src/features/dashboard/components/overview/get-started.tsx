import { Link } from "@tanstack/react-router";
import { Check, Circle } from "lucide-react";

import { cn } from "@/shared/lib/utils";

export type GetStartedStep = { label: string; done: boolean; to: string; action: string };

/** First steps for a new trader, ticked off from what they have actually done. */
export function GetStarted({ steps }: { steps: GetStartedStep[] }) {
  const done = steps.filter((step) => step.done).length;
  if (done === steps.length) return null;
  const percent = Math.round((done / steps.length) * 100);

  return (
    <section
      aria-labelledby="get-started-heading"
      className="dash-panel rounded-lg border border-t-border bg-t-surface p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="get-started-heading" className="text-base font-semibold text-t-ink">
            Get started
          </h2>
        </div>
        <span className="text-sm font-semibold tabular-nums text-t-muted">
          {done}/{steps.length}
        </span>
      </div>
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-t-soft"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Getting started progress"
      >
        <div
          className="h-full rounded-full bg-t-primary transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-3">
        {steps.map((step) => (
          <li
            key={step.label}
            className={cn(
              "flex items-center gap-3 rounded-md border px-3 py-3",
              step.done ? "border-transparent bg-t-soft/60" : "border-t-border",
            )}
          >
            {step.done ? (
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-t-primary text-white">
                <Check className="h-3.5 w-3.5" aria-hidden />
              </span>
            ) : (
              <Circle className="h-6 w-6 shrink-0 text-t-border" aria-hidden />
            )}
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-sm font-medium",
                  step.done ? "text-t-muted line-through" : "text-t-ink",
                )}
              >
                {step.label}
                <span className="sr-only">{step.done ? " (done)" : " (to do)"}</span>
              </p>
              {!step.done && (
                <Link
                  to={step.to}
                  search={{}}
                  className="text-xs font-semibold text-t-primary hover:underline"
                >
                  {step.action} →
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
