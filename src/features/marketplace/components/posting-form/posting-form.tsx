import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { createListing, type ListingRecord } from "@/features/marketplace/api/marketplace.api";
import { useSession } from "@/features/auth/hooks/use-session";
import {
  LISTING_STEP_FIELDS,
  LISTING_STEPS,
  listingDraftError,
  toCreateListingInput,
} from "@/features/marketplace/schemas/listing.schema";
import { useListingDraftStore } from "@/features/marketplace/stores/listing-draft-store";
import type { PostIntent } from "@/features/marketplace/types/commodity";
import { queryKeys } from "@/shared/api/query-keys";
import { useHydrated } from "@/shared/lib/persisted-store";
import { cn } from "@/shared/lib/utils";

import { PublishedNotice } from "./published-notice";
import { DetailsStep } from "./steps/details-step";
import { IntentStep } from "./steps/intent-step";
import { ProductStep } from "./steps/product-step";
import { ReviewStep } from "./steps/review-step";

type PostingFormProps = {
  /** Prefill from the posting page's buy/sell intent. */
  initialIntent?: PostIntent;
  onSubmitted?: (listing: ListingRecord) => void;
};

const ALL_INTENTS: readonly PostIntent[] = ["buy", "sell"];
const BUY_INTENT: readonly PostIntent[] = ["buy"];
const SELL_INTENT: readonly PostIntent[] = ["sell"];

/** Four steps: intent, product, details, review; the draft survives reloads. */
export function PostingForm({ initialIntent, onSubmitted }: PostingFormProps) {
  useHydrated(useListingDraftStore);
  const hydrated = useListingDraftStore((state) => state.hydrated);
  const draft = useListingDraftStore((state) => state.draft);
  const { setField, preferIntent, reset } = useListingDraftStore.getState();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [published, setPublished] = useState<ListingRecord | null>(null);
  const user = useSession().user;
  const allowedIntents =
    user?.role === "buyer" ? BUY_INTENT : user?.role === "seller" ? SELL_INTENT : ALL_INTENTS;
  const canPublish = Boolean(user?.verified && user.phone_verified);
  const savedHint = useDraftSavedHint(draft, hydrated);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!hydrated) return;
    if (initialIntent && allowedIntents.includes(initialIntent)) preferIntent(initialIntent);

    const selectedIntent = useListingDraftStore.getState().draft.intent;
    if (selectedIntent && !allowedIntents.includes(selectedIntent)) {
      setField("intent", allowedIntents[0] ?? "");
    } else if (!selectedIntent && allowedIntents.length === 1) {
      setField("intent", allowedIntents[0] ?? "");
    }
  }, [allowedIntents, hydrated, initialIntent, preferIntent, setField]);

  const publish = useMutation({
    mutationFn: createListing,
    onSuccess: (listing) => {
      reset();
      void queryClient.invalidateQueries({ queryKey: queryKeys.listings.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.listings });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.dashboardAll });
      onSubmitted?.(listing);
      setPublished(listing);
    },
    onError: (failure) => setError(failure.message || "Unable to publish your listing."),
  });

  const update: typeof setField = (key, value) => {
    setField(key, value);
    setError("");
  };

  const next = () => {
    const problem = listingDraftError(draft, LISTING_STEP_FIELDS[step]);
    setError(problem ?? "");
    if (!problem) setStep((s) => Math.min(s + 1, LISTING_STEPS.length - 1));
  };

  const submit = () => {
    const problem = listingDraftError(draft);
    setError(problem ?? "");
    if (!problem) publish.mutate(toCreateListingInput(draft));
  };

  if (published) {
    return (
      <PublishedNotice
        listing={published}
        onCreateAnother={() => {
          setStep(0);
          setPublished(null);
        }}
      />
    );
  }

  const stepProps = { draft, setField: update, error };
  return (
    <div className="space-y-5">
      <ol className="flex gap-2" aria-label="Progress">
        {LISTING_STEPS.map((label, i) => (
          <li key={label} className="flex-1">
            <button
              type="button"
              onClick={() => i < step && setStep(i)}
              className={cn(
                "h-1.5 w-full rounded-full transition-colors",
                i <= step ? "bg-t-primary" : "bg-t-border",
              )}
              aria-label={`Step ${i + 1}: ${label}`}
              aria-current={i === step ? "step" : undefined}
            />
          </li>
        ))}
      </ol>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-t-ink">
          Step {step + 1}: {LISTING_STEPS[step]}
        </p>
        {savedHint && <p className="text-xs font-medium text-t-success">Draft saved</p>}
      </div>

      <div className="rounded-2xl border border-t-border bg-t-surface p-4 sm:p-5">
        {step === 0 && (
          <IntentStep
            intent={draft.intent}
            allowedIntents={allowedIntents}
            onChoose={(intent) => {
              update("intent", intent);
              window.setTimeout(() => setStep(1), 220);
            }}
          />
        )}
        {step === 1 && <ProductStep {...stepProps} />}
        {step === 2 && <DetailsStep {...stepProps} />}
        {step === 3 && <ReviewStep {...stepProps} />}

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
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="ank-btn h-12 flex-1 rounded-xl border border-t-border text-sm font-semibold"
          >
            Back
          </button>
        )}
        {step < LISTING_STEPS.length - 1 ? (
          <button
            type="button"
            onClick={next}
            className="ank-btn h-12 flex-[1.4] rounded-xl bg-t-cta text-sm font-semibold text-white"
          >
            Continue
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={publish.isPending}
            className="ank-btn h-12 flex-[1.4] rounded-xl bg-t-cta text-sm font-semibold text-white disabled:opacity-60"
          >
            {publish.isPending ? "Saving…" : canPublish ? "Submit for approval" : "Save as draft"}
          </button>
        )}
      </div>
    </div>
  );
}

/** True for a moment after each change to the draft, once it has been loaded. */
function useDraftSavedHint(draft: unknown, hydrated: boolean) {
  const [visible, setVisible] = useState(false);
  const loaded = useRef(false);
  useEffect(() => {
    if (!hydrated) return undefined;
    // The draft read from storage on load is not a new save.
    if (!loaded.current) {
      loaded.current = true;
      return undefined;
    }
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 1200);
    return () => window.clearTimeout(timer);
  }, [draft, hydrated]);
  return visible;
}
