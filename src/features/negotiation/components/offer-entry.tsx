import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check, HandCoins, Repeat2 } from "lucide-react";
import { useState } from "react";

import { wsButton } from "@/features/dashboard/components/ui/workspace-styles";
import type {
  ConversationDetail,
  ThreadMessage,
} from "@/features/negotiation/api/conversations.api";
import {
  declineOffer,
  withdrawOffer,
  type Offer,
  type OfferStatus,
} from "@/features/negotiation/api/offers.api";
import { refreshConversations } from "@/features/negotiation/hooks/use-conversations";
import { offerSummaryTerms } from "@/features/negotiation/lib/offer-form";
import { formatClock } from "@/features/negotiation/lib/thread-format";
import { queryKeys } from "@/shared/api/query-keys";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

import { AcceptDialog } from "./accept-dialog";
import { OfferDialog } from "./offer-dialog";
import { QuotationSummary } from "./quotation-summary";

const STATUS_STYLE: Record<OfferStatus, string> = {
  open: "bg-sky-50 text-sky-800 ring-sky-200",
  accepted: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  declined: "bg-red-50 text-red-700 ring-red-200",
  countered: "bg-violet-50 text-violet-800 ring-violet-200",
  withdrawn: "bg-t-bg text-t-muted ring-t-border",
  expired: "bg-amber-50 text-amber-800 ring-amber-200",
  unsuccessful: "bg-t-bg text-t-muted ring-t-border",
};

export function OfferStatusBadge({ status }: { status: OfferStatus }) {
  const { t } = useLanguage();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        STATUS_STYLE[status],
      )}
    >
      {t(`offer.status.${status}` as MessageKey)}
    </span>
  );
}

/** An offer or counter-offer in the thread, with what the viewer can do about it. */
export function OfferEntry({
  entry,
  offer,
  userId,
  conversation,
}: {
  entry: ThreadMessage;
  offer: Offer | undefined;
  userId: string | undefined;
  conversation: ConversationDetail;
}) {
  const { t } = useLanguage();
  const [dialog, setDialog] = useState<"accept" | "counter" | "decline" | "withdraw" | null>(null);
  const mine = entry.sender_id === userId;
  const counter = entry.kind === "counter_offer";
  const heading = mine
    ? t(counter ? "offer.youCountered" : "offer.youMade")
    : t(counter ? "offer.theyCountered" : "offer.theyMade", {
        name: offer?.from_name ?? t("desk.trader"),
      });

  if (!offer) {
    return (
      <p className="mx-auto max-w-md text-center text-xs text-t-muted">
        {heading} · {formatClock(entry.created_at)}
      </p>
    );
  }

  const open = offer.status === "open";
  const recipient = offer.to_trader_id === userId;
  const Icon = counter ? Repeat2 : HandCoins;

  return (
    <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <article
        aria-label={heading}
        className={cn(
          "w-full max-w-md rounded-xl border bg-t-surface p-4 shadow-sm",
          open ? "border-t-primary/40" : "border-t-border",
        )}
      >
        <header className="mb-3 flex flex-wrap items-center gap-2">
          <Icon className="h-4 w-4 text-t-primary" aria-hidden />
          <h3 className="min-w-0 flex-1 text-sm font-semibold text-t-ink">{heading}</h3>
          <OfferStatusBadge status={offer.status} />
        </header>
        <QuotationSummary terms={offerSummaryTerms(offer)} />
        <footer className="mt-3 border-t border-t-border pt-3">
          <p className="text-xs text-t-muted">{formatClock(entry.created_at)}</p>
          {open && recipient && (
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDialog("accept")}
                className={cn(wsButton.primary, "bg-t-cta")}
              >
                <Check className="h-4 w-4" aria-hidden /> {t("accept.button")}
              </button>
              <button
                type="button"
                onClick={() => setDialog("counter")}
                className={wsButton.default}
              >
                <Repeat2 className="h-4 w-4" aria-hidden /> {t("offer.counter")}
              </button>
              <button
                type="button"
                onClick={() => setDialog("decline")}
                className={wsButton.default}
              >
                {t("offer.decline")}
              </button>
            </div>
          )}
          {open && !recipient && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="mr-auto text-xs text-t-muted">
                {t("offer.waiting", { name: offer.to_name ?? t("desk.trader") })}
              </span>
              <button
                type="button"
                onClick={() => setDialog("withdraw")}
                className={wsButton.default}
              >
                {t("offer.withdraw")}
              </button>
            </div>
          )}
        </footer>
      </article>

      {dialog === "accept" && (
        <AcceptDialog
          target={{ kind: "offer", offer }}
          counterpart={offer.from_name ?? t("desk.trader")}
          inConversation
          open
          onOpenChange={(next) => !next && setDialog(null)}
        />
      )}
      {dialog === "counter" && (
        <OfferDialog
          conversation={conversation}
          answering={offer}
          open
          onOpenChange={(next) => !next && setDialog(null)}
        />
      )}
      {(dialog === "decline" || dialog === "withdraw") && (
        <OfferReasonDialog offer={offer} action={dialog} onClose={() => setDialog(null)} />
      )}
    </div>
  );
}

/** Declining (recipient) or withdrawing (sender), with an optional reason the other side sees. */
function OfferReasonDialog({
  offer,
  action,
  onClose,
}: {
  offer: Offer;
  action: "decline" | "withdraw";
  onClose: () => void;
}) {
  const { t, tx } = useLanguage();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const run = useMutation({
    mutationFn: () =>
      (action === "decline" ? declineOffer : withdrawOffer)(offer.id, reason.trim() || null),
    onSuccess: () => {
      void refreshConversations(queryClient);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.me.conversationMessages(offer.inquiry_id),
      });
      onClose();
    },
    onError: () => void refreshConversations(queryClient),
  });
  const decline = action === "decline";

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="theme-digital max-w-md rounded-2xl border-t-border bg-t-surface text-t-ink">
        <DialogHeader>
          <DialogTitle>{decline ? t("offer.declineTitle") : t("offer.withdrawTitle")}</DialogTitle>
          <DialogDescription className="text-t-muted">
            {decline ? t("offer.declineText") : t("offer.withdrawText")}
          </DialogDescription>
        </DialogHeader>
        <label className="block text-sm font-semibold">
          {t("offer.reason")}
          <span className="ml-2 text-xs font-normal text-t-muted">{t("post.optional")}</span>
          <textarea
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="mt-2 w-full resize-none rounded-xl border border-t-border bg-t-bg p-3 text-sm font-normal outline-none focus:ring-2 focus:ring-t-primary/30"
          />
        </label>
        {run.error && (
          <p className="text-xs font-semibold text-red-600" role="alert">
            {tx(run.error.message)}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="ank-btn h-11 rounded-xl border border-t-border px-4 text-sm font-semibold"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            disabled={run.isPending}
            onClick={() => run.mutate()}
            className={cn(
              "ank-btn h-11 rounded-xl bg-red-600 px-4 text-sm font-bold text-white disabled:opacity-50",
              run.isPending && "cursor-wait",
            )}
          >
            {decline ? t("offer.declineConfirm") : t("offer.withdrawConfirm")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Above the reply box: Make an offer when the server would allow one, else a
 * short reason (nothing while an offer is open: its card has the actions).
 */
export function OfferBar({ conversation }: { conversation: ConversationDetail }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const { can_offer: canOffer, reason } = conversation.offer_availability;
  if (reason === "offer_open") return null;

  const seller = conversation.my_role === "seller";
  let note: string | null = null;
  if (reason === "verification_required") note = t("offer.block.verify");
  else if (reason === "listing_closed") note = t("offer.block.closed");
  else if (reason === "quotation_required")
    note = seller ? t("offer.block.quoteFirstSeller") : t("offer.block.quoteFirstBuyer");
  else if (reason === "quotation_closed") note = t("offer.block.quotationClosed");
  // An agreed deal is not "closed" to the traders: say where its order stands.
  const order = conversation.orders[0];
  if (!canOffer && order) {
    note =
      order.status === "completed"
        ? t("offer.block.dealDone")
        : order.status === "cancelled"
          ? t("offer.block.dealCancelled")
          : t("offer.block.dealAgreed");
  }

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-t-border bg-t-bg/60 px-3 py-2 text-xs text-t-muted sm:px-4">
      {canOffer ? (
        <>
          <span className="mr-auto">{t("offer.barHint")}</span>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={cn(wsButton.default, "h-8")}
          >
            <HandCoins className="h-4 w-4" aria-hidden /> {t("offer.title.make")}
          </button>
        </>
      ) : (
        <>
          <span className="mr-auto">{note}</span>
          {order && (
            <Link
              to="/dashboard/orders/$orderId"
              params={{ orderId: order.id }}
              className="font-medium text-t-primary hover:underline"
            >
              {t("order.view")}
            </Link>
          )}
          {reason === "verification_required" && (
            <Link to="/dashboard/profile" className="font-medium text-t-primary hover:underline">
              {t("offer.block.verifyLink")}
            </Link>
          )}
          {reason === "quotation_required" && seller && (
            <Link
              to="/explore/offers/$postId"
              params={{ postId: conversation.listing.id }}
              className="font-medium text-t-primary hover:underline"
            >
              {t("msg.q.manage")}
            </Link>
          )}
        </>
      )}
      {open && <OfferDialog conversation={conversation} open onOpenChange={setOpen} />}
    </div>
  );
}
