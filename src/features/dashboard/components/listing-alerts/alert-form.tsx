import { useState } from "react";

import type { ListingAlert } from "@/features/dashboard/api/alerts.api";
import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { DetailsStep } from "@/features/dashboard/components/listing-alerts/steps/details-step";
import { IntentStep } from "@/features/dashboard/components/listing-alerts/steps/intent-step";
import { ProductStep } from "@/features/dashboard/components/listing-alerts/steps/product-step";
import { ReviewStep } from "@/features/dashboard/components/listing-alerts/steps/review-step";
import { useAlertDraft } from "@/features/dashboard/hooks/use-alert-draft";
import { useSaveListingAlert } from "@/features/dashboard/hooks/use-listing-alerts";
import { ALERT_STEPS } from "@/features/dashboard/lib/listing-alert-options";
import { cn } from "@/shared/lib/utils";

const LAST_STEP = ALERT_STEPS.length - 1;
/** Steps whose values the API validates; checked again before saving. */
const CHECKED_STEPS = [1, 2];
const stepButton = "ank-btn h-12 rounded-xl text-sm font-semibold";

/** The step-by-step alert form: progress, the current step, and Back / Continue / Save. */
export function AlertForm({ alert, onDone }: { alert: ListingAlert | null; onDone: () => void }) {
  const save = useSaveListingAlert();
  const form = useAlertDraft(alert);
  const { preview, error, setError, problemOn, payload } = form;
  // Editing opens on the review, where every step is one tap away.
  const [step, setStep] = useState(alert ? LAST_STEP : 0);
  const [reached, setReached] = useState(alert ? LAST_STEP : 0);

  const goTo = (index: number) => {
    setError("");
    setStep(index);
    setReached((current) => Math.max(current, index));
  };
  const next = () => {
    const problem = problemOn(step);
    setError(problem);
    if (!problem) goTo(Math.min(step + 1, LAST_STEP));
  };
  const submit = () => {
    const failing = CHECKED_STEPS.find((index) => problemOn(index));
    if (failing !== undefined) {
      setStep(failing);
      setError(problemOn(failing));
      return;
    }
    save.mutate(
      { ...(alert ? { id: alert.id } : {}), input: payload },
      {
        onSuccess: onDone,
        onError: (failure) => setError(failure.message || "Unable to save the alert."),
      },
    );
  };

  return (
    <DashPanel title="Alert details" className="mx-auto w-full max-w-4xl">
      <div className="mx-auto w-full max-w-3xl space-y-5">
        <ol className="flex gap-2" aria-label="Progress">
          {ALERT_STEPS.map((label, index) => (
            <li key={label} className="flex-1">
              <button
                type="button"
                onClick={() => index <= reached && goTo(index)}
                className={cn(
                  "h-1.5 w-full rounded-full transition-colors",
                  index <= step ? "bg-t-primary" : "bg-t-border",
                )}
                aria-label={`Step ${index + 1}: ${label}`}
                aria-current={index === step ? "step" : undefined}
              />
            </li>
          ))}
        </ol>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-t-ink">
            Step {step + 1}: {ALERT_STEPS[step]}
          </p>
          {preview.total !== null ? (
            <p
              className={cn(
                "text-xs font-medium text-t-muted transition-opacity",
                preview.isFetching && "opacity-60",
              )}
              aria-live="polite"
            >
              {preview.total.toLocaleString()} live{" "}
              {preview.total === 1 ? "listing matches" : "listings match"} now
            </p>
          ) : null}
        </div>

        <div className="rounded-2xl border border-t-border bg-t-surface p-4 sm:p-5">
          {step === 0 && <IntentStep form={form} onPicked={() => goTo(1)} />}
          {step === 1 && <ProductStep form={form} />}
          {step === 2 && <DetailsStep form={form} />}
          {step === 3 && <ReviewStep form={form} onEdit={goTo} />}

          {error && (
            <p
              className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
              role="alert"
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => (step > 0 ? goTo(step - 1) : onDone())}
            className={cn(stepButton, "flex-1 border border-t-border")}
          >
            {step > 0 ? "Back" : "Cancel"}
          </button>
          {step < LAST_STEP ? (
            <button
              type="button"
              onClick={next}
              className={cn(stepButton, "flex-[1.4] bg-t-cta text-white")}
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={save.isPending}
              className={cn(stepButton, "flex-[1.4] bg-t-cta text-white disabled:opacity-60")}
            >
              {save.isPending ? "Saving…" : alert ? "Save alert" : "Create alert"}
            </button>
          )}
        </div>
      </div>
    </DashPanel>
  );
}
