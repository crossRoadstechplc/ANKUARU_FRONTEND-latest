import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, ShieldCheck } from "lucide-react";

import type { Offer } from "@/features/negotiation/api/offers.api";
import { acceptOffer, acceptQuotation } from "@/features/negotiation/api/orders.api";
import type { Quotation } from "@/features/negotiation/api/quotations.api";
import { offerSummaryTerms } from "@/features/negotiation/lib/offer-form";
import { queryKeys } from "@/shared/api/query-keys";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

import { QuotationSummary } from "./quotation-summary";

export type AcceptTarget =
  { kind: "quotation"; quotation: Quotation } | { kind: "offer"; offer: Offer };

/**
 * Accepting is final: it makes an order and shares both traders' contact
 * details. The dialog shows exactly the terms being accepted, then the order.
 */
export function AcceptDialog({
  target,
  counterpart,
  open,
  onOpenChange,
  /** Hide the "open conversation" link when the dialog is already in it. */
  inConversation = false,
}: {
  target: AcceptTarget;
  counterpart: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inConversation?: boolean;
}) {
  const { t, tx } = useLanguage();
  const queryClient = useQueryClient();
  const inquiryId =
    target.kind === "quotation" ? target.quotation.inquiry_id : target.offer.inquiry_id;
  const accept = useMutation({
    mutationFn: () =>
      target.kind === "quotation"
        ? acceptQuotation(target.quotation.id, target.quotation.version)
        : acceptOffer(target.offer.id),
    // Success or a refusal (terms changed, quantity gone): everything shown may be out of date.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.inquiries });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.quotations });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.listings });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.dashboardAll });
    },
  });
  const order = accept.data;
  const terms = target.kind === "quotation" ? target.quotation : offerSummaryTerms(target.offer);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) accept.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="theme-digital flex max-h-[92dvh] max-w-xl flex-col overflow-hidden rounded-2xl border-t-border bg-t-surface text-t-ink">
        <DialogHeader className="text-left">
          <DialogTitle>
            {order
              ? t("accept.doneTitle")
              : target.kind === "quotation"
                ? t("accept.titleQuotation")
                : t("accept.titleOffer")}
          </DialogTitle>
          <DialogDescription className="text-t-muted">
            {order
              ? t("accept.doneText", { reference: order.reference })
              : t("accept.intro", { name: counterpart })}
          </DialogDescription>
        </DialogHeader>

        {order ? (
          <div className="space-y-4">
            <p className="flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
              <CheckCircle2 className="size-5 shrink-0" aria-hidden />
              {t("accept.contactShared", { name: counterpart })}
            </p>
            <div className="flex flex-wrap justify-end gap-3">
              {!inConversation && (
                <Link
                  to="/dashboard/inquiries/$inquiryId"
                  params={{ inquiryId }}
                  className="ank-btn inline-flex h-11 items-center rounded-xl border border-t-border px-4 text-sm font-semibold text-t-ink"
                >
                  {t("accept.openConversation")}
                </Link>
              )}
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="ank-btn h-11 rounded-xl bg-t-primary px-5 text-sm font-semibold text-white"
              >
                {t("common.done")}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <QuotationSummary terms={terms} />
              <p className="mt-4 flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
                <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
                {t("accept.warning")}
              </p>
              {accept.error && (
                <p
                  className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
                  role="alert"
                >
                  {tx(accept.error.message)}
                </p>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="ank-btn h-11 rounded-xl border border-t-border px-4 text-sm font-semibold"
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                disabled={accept.isPending || Boolean(accept.error)}
                onClick={() => accept.mutate()}
                className={cn(
                  "ank-btn h-11 rounded-xl bg-t-cta px-5 text-sm font-bold text-white disabled:opacity-60",
                  accept.isPending && "cursor-wait",
                )}
              >
                {accept.isPending ? t("common.sending") : t("accept.confirm")}
              </button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
