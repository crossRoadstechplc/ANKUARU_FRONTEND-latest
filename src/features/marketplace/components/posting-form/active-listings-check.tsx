import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronRight, Clock3, Loader2, X } from "lucide-react";
import { useState } from "react";

import { IntentTag } from "@/features/dashboard/components/ui/workspace";
import { productName } from "@/features/dashboard/hooks/use-trader-desk";
import { closeMyListing, type ListingRecord } from "@/features/marketplace/api/marketplace.api";
import { regionLabel } from "@/features/marketplace/lib/commodity-labels";
import { daysUntil } from "@/features/marketplace/schemas/listing.schema";
import type { CoffeeRegion } from "@/features/marketplace/types/commodity";
import { queryKeys } from "@/shared/api/query-keys";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

type Answer = "kept" | "closed";

/**
 * Shown before a new listing: the trader's open listings that end soon, each
 * answered yes (still available) or no (closed now), so the market only shows
 * what can still be traded.
 */
export function ActiveListingsCheck({
  listings,
  onContinue,
}: {
  listings: ListingRecord[];
  onContinue: () => void;
}) {
  const { t, tx } = useLanguage();
  const queryClient = useQueryClient();
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const answer = (id: string, value: Answer) =>
    setAnswers((current) => ({ ...current, [id]: value }));
  const close = useMutation({
    mutationFn: (id: string) => closeMyListing(id),
    onSuccess: (_listing, id) => {
      answer(id, "closed");
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.listings });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.dashboardAll });
      void queryClient.invalidateQueries({ queryKey: queryKeys.listings.all });
    },
  });
  const anyAnswered = Object.keys(answers).length > 0;

  return (
    <section aria-labelledby="active-listings-check" className="space-y-3">
      <h2 id="active-listings-check" className="text-base font-semibold text-t-ink">
        {t("post.check.title")}
      </h2>
      <ul className="space-y-2">
        {listings.map((listing) => {
          const state = answers[listing.id];
          const closing = close.isPending && close.variables === listing.id;
          const details = [
            listing.grade && t("post.check.grade", { grade: listing.grade }),
            listing.region && regionLabel(listing.region as CoffeeRegion),
            listing.quantity,
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <li
              key={listing.id}
              className={cn(
                "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-3 transition-colors",
                state === "closed"
                  ? "border-t-border bg-t-bg"
                  : state === "kept"
                    ? "border-t-success/30 bg-t-success/5"
                    : "border-t-border bg-t-surface",
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2">
                  <IntentTag intent={listing.intent} />
                  <span
                    className={cn(
                      "truncate text-sm font-semibold text-t-ink",
                      state === "closed" && "text-t-muted line-through",
                    )}
                  >
                    {productName(listing)}
                  </span>
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-t-muted">
                  {details && <span>{details}</span>}
                  {listing.expires_at && <EndsIn date={listing.expires_at} />}
                </p>
              </div>
              {state ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 text-xs font-semibold",
                    state === "kept" ? "text-t-success" : "text-t-muted",
                  )}
                >
                  {state === "kept" ? (
                    <Check className="h-3.5 w-3.5" aria-hidden />
                  ) : (
                    <X className="h-3.5 w-3.5" aria-hidden />
                  )}
                  {t(state === "kept" ? "post.check.kept" : "post.check.closed")}
                </span>
              ) : (
                <div className="flex shrink-0 gap-2" role="group" aria-label={productName(listing)}>
                  <button
                    type="button"
                    disabled={closing}
                    onClick={() => answer(listing.id, "kept")}
                    className="inline-flex h-9 min-w-16 items-center justify-center gap-1 rounded-lg bg-t-success px-3 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden />
                    {t("post.check.yes")}
                  </button>
                  <button
                    type="button"
                    disabled={closing}
                    onClick={() => close.mutate(listing.id)}
                    className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-t-border px-3 text-xs font-semibold text-t-ink transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                  >
                    {closing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                    ) : (
                      <X className="h-3.5 w-3.5" aria-hidden />
                    )}
                    {closing ? t("post.check.closing") : t("post.check.no")}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {close.error && (
        <p role="alert" className="text-sm text-red-700">
          {tx(close.error.message)}
        </p>
      )}
      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={onContinue}
          disabled={close.isPending}
          className={cn(
            "inline-flex h-11 min-w-[8rem] items-center justify-center gap-1 rounded-lg px-5 text-sm font-semibold transition disabled:opacity-60",
            anyAnswered
              ? "bg-t-primary text-white hover:brightness-110"
              : "border border-t-border text-t-ink hover:bg-t-bg",
          )}
        >
          {t(anyAnswered ? "post.check.continue" : "post.check.skip")}
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </section>
  );
}

/** "Ends today", "Ends tomorrow" or "Ends in 3 days", in amber. */
function EndsIn({ date }: { date: string }) {
  const { t } = useLanguage();
  const days = daysUntil(date);
  return (
    <span className="inline-flex items-center gap-1 font-medium text-amber-700">
      <Clock3 className="h-3 w-3" aria-hidden />
      {days <= 0
        ? t("post.check.endsToday")
        : days === 1
          ? t("post.check.endsTomorrow")
          : t("post.check.endsIn", { days })}
    </span>
  );
}
