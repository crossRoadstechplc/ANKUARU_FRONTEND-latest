import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Check, ChevronLeft, ChevronRight, Loader2, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  createListing,
  fetchMyListings,
  type CreateListingInput,
  type ListingRecord,
} from "@/features/marketplace/api/marketplace.api";
import { useSession } from "@/features/auth/hooks/use-session";
import { openSignIn } from "@/features/auth/stores/sign-in-modal-store";
import {
  LISTING_STEP_FIELDS,
  LISTING_STEPS,
  endsSoon,
  listingDraftError,
  OPEN_LISTING_STATUSES,
  toCreateListingInputs,
} from "@/features/marketplace/schemas/listing.schema";
import { reportListingsSaved } from "@/features/marketplace/lib/listing-analytics";
import { useListingDraftStore } from "@/features/marketplace/stores/listing-draft-store";
import type { PostIntent } from "@/features/marketplace/types/commodity";
import { queryKeys } from "@/shared/api/query-keys";
import { token, track } from "@/shared/lib/analytics";
import { useHydrated } from "@/shared/lib/persisted-store";
import { cn } from "@/shared/lib/utils";

import { ActiveListingsCheck } from "./active-listings-check";
import { PublishedNotice } from "./published-notice";
import { IntentStep } from "./steps/intent-step";
import { ProductStep } from "./steps/product-step";
import { ReviewStep } from "./steps/review-step";
import { messageRef } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

type PostingFormProps = {
  /** Prefill from the posting page's buy/sell intent. */
  initialIntent?: PostIntent;
  onSubmitted?: (listing: ListingRecord) => void;
  /** "modal": steps and buttons stay put while the step between them scrolls. */
  layout?: "modal" | "page";
};

/** Some products of a multi-product post went through before one failed. */
class PartialPostError extends Error {
  constructor(
    readonly posted: ListingRecord[],
    readonly total: number,
    cause: unknown,
  ) {
    const reason =
      cause instanceof Error ? cause.message : messageRef("post.unableToPublish");
    super(
      posted.length > 0
        ? messageRef("post.partial", {
            posted: posted.length,
            total,
            next: posted.length + 1,
            reason,
          })
        : reason,
    );
  }
}

/** Posts each product as its own listing, in order, stopping at the first failure. */
async function postAll(inputs: CreateListingInput[]): Promise<ListingRecord[]> {
  const posted: ListingRecord[] = [];
  for (const input of inputs) {
    try {
      posted.push(await createListing(input));
    } catch (failure) {
      throw new PartialPostError(posted, inputs.length, failure);
    }
  }
  return posted;
}

const ALL_INTENTS: readonly PostIntent[] = ["buy", "sell"];
const BUY_INTENT: readonly PostIntent[] = ["buy"];
const SELL_INTENT: readonly PostIntent[] = ["sell"];

/**
 * Three steps: intent, product (with price and availability), review; the draft survives reloads.
 * Guests can fill in every step; posting asks them to sign in, and the listing
 * is then saved to their new session's account as a draft.
 */
export function PostingForm({ initialIntent, onSubmitted, layout = "page" }: PostingFormProps) {
  const { t, tx } = useLanguage();
  const modal = layout === "modal";
  const bodyRef = useRef<HTMLDivElement>(null);
  useHydrated(useListingDraftStore);
  const hydrated = useListingDraftStore((state) => state.hydrated);
  const draft = useListingDraftStore((state) => state.draft);
  const {
    setField,
    setProductField,
    addProduct,
    addGrade,
    removeProduct,
    preferIntent,
    reset,
    dropPosted,
  } = useListingDraftStore.getState();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [published, setPublished] = useState<ListingRecord[] | null>(null);
  // A guest pressed Post: save the listing as a draft once they have signed in.
  const [awaitingSignIn, setAwaitingSignIn] = useState(false);
  const { status: sessionStatus, user } = useSession();
  /** The post in flight began as a guest's draft (saved as a draft after signing in). */
  const guestStarted = useRef(false);
  const started = useRef(false);
  const allowedIntents =
    user?.role === "buyer" ? BUY_INTENT : user?.role === "seller" ? SELL_INTENT : ALL_INTENTS;
  const canPublish = Boolean(user?.verified && user.phone_verified);
  const savedHint = useDraftSavedHint(draft, hydrated);
  const queryClient = useQueryClient();

  // Before a new listing, the trader confirms their open listings that end
  // soon are still available, or closes them. The list is taken once, so a listing closed in
  // the check stays in view, marked closed.
  const myListings = useQuery({
    queryKey: queryKeys.me.listings,
    queryFn: fetchMyListings,
    enabled: Boolean(user),
  });
  const [openListings, setOpenListings] = useState<ListingRecord[] | null>(null);
  const [listingsChecked, setListingsChecked] = useState(false);
  useEffect(() => {
    if (openListings || !myListings.data) return;
    setOpenListings(
      // Only open listings whose deadline is close are asked about.
      myListings.data.filter(
        (listing) => OPEN_LISTING_STATUSES.includes(listing.status) && endsSoon(listing.expires_at),
      ),
    );
  }, [myListings.data, openListings]);

  // Signed in after pressing Post as a guest: save it to the account as a draft.
  // Runs before the intent check below, which would otherwise quietly switch a
  // side this account may not post.
  useEffect(() => {
    if (!awaitingSignIn || !user || !hydrated) return;
    setAwaitingSignIn(false);
    const current = useListingDraftStore.getState().draft;
    if (current.intent && !allowedIntents.includes(current.intent)) {
      setError(allowedIntents[0] === "buy" ? "post.onlyBuy" : "post.onlySell");
      setStep(0);
      return;
    }
    guestStarted.current = true;
    publish.mutate(toCreateListingInputs(current).map((input) => ({ ...input, draft: true })));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per sign-in
  }, [awaitingSignIn, user, hydrated]);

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

  const refreshListings = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.listings.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.me.listings });
    void queryClient.invalidateQueries({ queryKey: queryKeys.me.dashboardAll });
  };
  // Each step starts at its top.
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [step]);

  const publish = useMutation({
    mutationFn: postAll,
    onSuccess: (listings) => {
      reportListingsSaved(listings, "posting_form", guestStarted.current);
      guestStarted.current = false;
      reset();
      refreshListings();
      const [first] = listings;
      if (first) onSubmitted?.(first);
      setPublished(listings);
    },
    onError: (failure) => {
      // Keep only the products that did not go through, so none is posted twice.
      if (failure instanceof PartialPostError && failure.posted.length > 0) {
        // Only the products the API accepted are reported.
        reportListingsSaved(failure.posted, "posting_form", guestStarted.current);
        dropPosted(failure.posted.length);
        refreshListings();
      }
      guestStarted.current = false;
      setError(failure.message || "post.unableToPublish");
    },
  });

  const update: typeof setField = (key, value) => {
    setField(key, value);
    setError("");
  };

  // Once per opening of the form (the modal mounts a fresh form each time), after the
  // session is known so `signed_in` is right; the ref survives StrictMode's re-run.
  useEffect(() => {
    if (started.current || sessionStatus === "unknown") return;
    started.current = true;
    track("post_listing_start", { entry: layout, signed_in: sessionStatus === "signed-in" });
  }, [sessionStatus, layout]);

  /** Reports reaching step `to` (0-based) of LISTING_STEPS. */
  const reportStep = (to: number) =>
    track("post_listing_step", { step_number: to + 1, step_name: token(LISTING_STEPS[to]) });

  // Buy or sell must be picked by hand on the first step, even when a saved
  // draft, the posting page or the account role already filled it in.
  const [intentChosen, setIntentChosen] = useState(false);
  const continueDisabled = step === 0 && (!intentChosen || !draft.intent);

  const next = () => {
    if (continueDisabled) return;
    const problem = listingDraftError(draft, LISTING_STEP_FIELDS[step]);
    setError(problem ?? "");
    if (problem) return;
    const to = Math.min(step + 1, LISTING_STEPS.length - 1);
    if (to !== step) reportStep(to);
    setStep((s) => Math.min(s + 1, LISTING_STEPS.length - 1));
  };

  const submit = () => {
    const problem = listingDraftError(draft);
    setError(problem ?? "");
    if (problem) return;
    if (!user) {
      // Guests sign in here; the draft is kept and saved once they have.
      setAwaitingSignIn(true);
      openSignIn("post_listing", null);
      return;
    }
    publish.mutate(toCreateListingInputs(draft));
  };

  if (published) {
    return (
      <div className={cn(modal && "min-h-0 flex-1 overflow-y-auto px-5 pb-6 sm:px-7")}>
        <PublishedNotice
          listings={published}
          verified={canPublish}
          onCreateAnother={() => {
            setStep(0);
            setIntentChosen(false);
            setPublished(null);
          }}
        />
      </div>
    );
  }

  // A failed load never blocks posting; a guest posting after sign-in is not stopped either.
  const checking = Boolean(user) && !listingsChecked && !awaitingSignIn && !myListings.isError;
  if (checking && (myListings.isPending || openListings === null)) {
    return (
      <div className="flex min-h-40 items-center justify-center text-t-muted" role="status">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
        <span className="sr-only">{t("common.loading")}</span>
      </div>
    );
  }
  if (checking && openListings && openListings.length > 0) {
    return (
      <div
        className={cn(
          modal
            ? "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 sm:px-7"
            : "rounded-xl border border-t-border bg-t-surface p-5 sm:p-7",
        )}
      >
        <ActiveListingsCheck listings={openListings} onContinue={() => setListingsChecked(true)} />
      </div>
    );
  }

  const clearError = () => setError("");
  const stepProps = {
    draft,
    setField: update,
    setProductField: ((index, key, value) => {
      setProductField(index, key, value);
      clearError();
    }) as typeof setProductField,
    addProduct: () => {
      addProduct();
      clearError();
    },
    addGrade: (index: number) => {
      addGrade(index);
      clearError();
    },
    removeProduct: (index: number) => {
      removeProduct(index);
      clearError();
    },
    error,
  };
  const productCount = draft.extraProducts.length + 1;
  const last = step === LISTING_STEPS.length - 1;
  const hasDraft = Boolean(
    draft.categoryId || draft.productId || draft.description || draft.extraProducts.length,
  );
  const startOver = () => {
    if (!window.confirm(t("post.confirmClear"))) return;
    reset();
    setStep(0);
    setIntentChosen(false);
    setError("");
  };
  const many = { count: productCount };
  const submitLabel = publish.isPending
    ? productCount > 1
      ? t("post.savingMany", many)
      : t("post.saving")
    : !user
      ? productCount > 1
        ? t("post.postMany", many)
        : t("post.postListing")
      : canPublish
        ? productCount > 1
          ? t("post.submitMany", many)
          : t("post.submitApproval")
        : productCount > 1
          ? t("post.saveDrafts", many)
          : t("post.saveDraft");

  return (
    <div className={cn(modal ? "flex min-h-0 flex-1 flex-col" : "space-y-5")}>
      {/* Named steps: done ones show a tick and can be revisited. */}
      <div className={cn(modal && "shrink-0 border-b border-t-border px-5 pb-4 sm:px-7")}>
        <ol className="flex items-center" aria-label={t("post.progress")}>
          {LISTING_STEPS.map((label, i) => {
            const done = i < step;
            const current = i === step;
            return (
              <li key={label} className={cn("flex items-center", i > 0 && "flex-1")}>
                {i > 0 && (
                  <span
                    className={cn(
                      "mx-2 h-px flex-1 transition-colors sm:mx-3",
                      i <= step ? "bg-t-primary" : "bg-t-border",
                    )}
                    aria-hidden
                  />
                )}
                <button
                  type="button"
                  onClick={() => done && setStep(i)}
                  disabled={!done}
                  aria-current={current ? "step" : undefined}
                  className="group flex items-center gap-2 rounded-md text-left disabled:cursor-default"
                >
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold transition-colors",
                      done && "bg-t-primary text-white group-hover:brightness-110",
                      current && "bg-t-primary/10 text-t-primary ring-2 ring-t-primary",
                      !done && !current && "border border-t-border text-t-muted",
                    )}
                    aria-hidden
                  >
                    {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
                  </span>
                  <span
                    className={cn(
                      "text-sm font-medium",
                      current
                        ? "text-t-ink"
                        : done
                          ? "text-t-ink group-hover:text-t-primary"
                          : "text-t-muted",
                      !current && "hidden sm:inline",
                    )}
                  >
                    {t(`post.step.${label}`)}
                    <span className="sr-only">
                      {done ? t("post.stepDone") : current ? t("post.stepCurrent") : ""}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-4 flex min-h-5 items-center justify-between gap-2 text-xs">
          <span className="text-t-muted">
            {t("post.stepOf", { n: step + 1, count: LISTING_STEPS.length })}
            {productCount > 1 && t("post.productsCount", many)}
          </span>
          <span className="flex items-center gap-3">
            {savedHint && (
              <span className="inline-flex items-center gap-1 font-medium text-t-success">
                <Check className="h-3.5 w-3.5" aria-hidden />
                {t("post.draftSaved")}
              </span>
            )}
            {hasDraft && (
              <button
                type="button"
                onClick={startOver}
                className="inline-flex items-center gap-1 font-medium text-t-muted hover:text-red-700"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                {t("post.clearDraft")}
              </button>
            )}
          </span>
        </div>
      </div>

      {/* Only this part scrolls in the modal; the steps and buttons stay in view. */}
      <div
        ref={bodyRef}
        className={cn(
          modal
            ? "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7"
            : "rounded-xl border border-t-border bg-t-surface p-5 sm:p-7",
        )}
      >
        {step === 0 && (
          <IntentStep
            intent={intentChosen ? draft.intent : ""}
            allowedIntents={allowedIntents}
            onChoose={(intent) => {
              update("intent", intent);
              setIntentChosen(true);
              reportStep(1);
              window.setTimeout(() => setStep(1), 220);
            }}
          />
        )}
        {step === 1 && <ProductStep {...stepProps} />}
        {step === 2 && <ReviewStep {...stepProps} />}
      </div>

      <div
        className={cn(
          "space-y-3",
          modal && "shrink-0 border-t border-t-border bg-t-surface px-5 pb-5 pt-4 sm:px-7",
        )}
      >
        {/* Next to the buttons, so a problem is never scrolled out of sight. */}
        {error && (
          <p
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
            role="alert"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {tx(error)}
          </p>
        )}
        <div className="flex items-center justify-between gap-3">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => {
                setError("");
                setStep((s) => s - 1);
              }}
              className="inline-flex h-11 items-center justify-center gap-1 rounded-lg border border-t-border bg-t-surface px-4 text-sm font-medium text-t-ink transition hover:bg-t-bg"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
              {t("common.back")}
            </button>
          ) : (
            <span />
          )}
          {!last ? (
            <button
              type="button"
              onClick={next}
              disabled={continueDisabled}
              className="inline-flex h-11 min-w-[10rem] items-center justify-center gap-1 rounded-lg bg-t-primary px-5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {step === 0 && continueDisabled ? t("post.chooseBuySell") : t("common.continue")}
              {!continueDisabled && <ChevronRight className="h-4 w-4" aria-hidden />}
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={publish.isPending}
              className="inline-flex h-11 min-w-[10rem] items-center justify-center gap-2 rounded-lg bg-t-primary px-5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
            >
              {publish.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {submitLabel}
            </button>
          )}
        </div>
        {!user && last && (
          <p className="text-center text-xs leading-5 text-t-muted">
            {t(productCount > 1 ? "post.signInNextMany" : "post.signInNextOne")}
          </p>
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
