import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, ExternalLink, Lock } from "lucide-react";

import { Avatar, IntentTag, statusLabel } from "@/features/dashboard/components/ui/workspace";
import { wsButton, wsInput } from "@/features/dashboard/components/ui/workspace-styles";
import {
  INQUIRY_STATUSES,
  inquiryProduct,
  useInquiryStatus,
} from "@/features/dashboard/hooks/use-trader-desk";
import type { InquiryStatus } from "@/features/marketplace/api/marketplace.api";
import type { ConversationDetail } from "@/features/negotiation/api/conversations.api";
import {
  formatAmount,
  formatQuantityText,
  QuotationStatusBadge,
} from "@/features/negotiation/components/quotation-summary";
import { OfferStatusBadge } from "@/features/negotiation/components/offer-entry";
import { ContactLines } from "@/features/negotiation/components/order-entry";
import { refreshConversations } from "@/features/negotiation/hooks/use-conversations";
import { formatDate } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

/** Who the conversation is with, what it is about, its quotations and its status. */
export function ConversationDetails({ conversation }: { conversation: ConversationDetail }) {
  const { t, tx } = useLanguage();
  const queryClient = useQueryClient();
  const statusChange = useInquiryStatus();
  const { counterpart, listing } = conversation;
  const product =
    listing.product_name ?? inquiryProduct({ listing_product: listing.product }) ?? listing.product;
  const owner = conversation.my_role === (listing.intent === "buy" ? "buyer" : "seller");

  const facts: [string, string | null][] = [
    [t("inq.reference"), listing.reference],
    [t("msg.d.quantity"), listing.quantity],
    [t("msg.d.grade"), listing.grade],
    [t("msg.d.process"), listing.process],
    [t("msg.d.region"), listing.region],
  ];

  return (
    <div className="divide-y divide-t-border text-sm">
      <section className="p-4">
        <h3 className="mb-3 text-xs font-medium text-t-muted">
          {conversation.my_role === "buyer" ? t("inq.seller") : t("inq.buyer")}
        </h3>
        <div className="flex items-center gap-3">
          <Avatar name={counterpart?.name ?? t("desk.trader")} className="h-10 w-10 text-sm" />
          <div className="min-w-0">
            <p className="truncate font-medium text-t-ink">
              {counterpart?.name ?? t("desk.trader")}
            </p>
            {counterpart && (
              <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-t-muted">
                {counterpart.verified && (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> {t("msg.d.verified")}
                  </span>
                )}
                <span>
                  {t("msg.d.memberSince", { date: formatDate(counterpart.member_since) })}
                </span>
              </p>
            )}
          </div>
        </div>
        {conversation.contact ? (
          <ContactLines
            contact={conversation.contact}
            name={counterpart?.name ?? t("desk.trader")}
            className="mt-3 rounded-lg bg-emerald-50/60 p-3"
          />
        ) : (
          <p className="mt-3 flex gap-2 rounded-lg bg-t-bg p-3 text-xs leading-5 text-t-muted">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            {t("msg.d.contactLocked")}
          </p>
        )}
      </section>

      <section className="p-4">
        <h3 className="mb-3 flex items-center justify-between gap-2 text-xs font-medium text-t-muted">
          {t("inq.listing")} <IntentTag intent={listing.intent} />
        </h3>
        <p className="font-medium text-t-ink">{product}</p>
        <dl className="mt-2 space-y-1.5">
          {facts
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-t-muted">{label}</dt>
                <dd
                  className={
                    label === t("inq.reference")
                      ? "whitespace-nowrap text-right font-mono text-xs leading-5 text-t-ink"
                      : "text-right text-t-ink"
                  }
                >
                  {value}
                </dd>
              </div>
            ))}
        </dl>
        <div className="mt-3 flex flex-wrap gap-2">
          {listing.live ? (
            <Link
              to="/explore/offers/$postId"
              params={{ postId: listing.id }}
              className={wsButton.default}
            >
              <ExternalLink className="h-4 w-4" aria-hidden /> {t("ml.viewOnMarket")}
            </Link>
          ) : (
            <p className="text-xs text-t-muted">{t("msg.d.notLive")}</p>
          )}
          {owner && (
            <Link
              to="/dashboard/iois"
              search={{ listing: listing.id }}
              className={wsButton.default}
            >
              {t("inq.openInListings")}
            </Link>
          )}
        </div>
      </section>

      {conversation.quotations.length > 0 && (
        <section className="p-4">
          <h3 className="mb-3 text-xs font-medium text-t-muted">{t("msg.d.quotations")}</h3>
          <ul className="space-y-2">
            {conversation.quotations.map((quotation) => (
              <li key={quotation.id} className="rounded-lg border border-t-border p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-t-ink">
                    {formatAmount(quotation.total_amount, quotation.currency)}
                  </span>
                  <QuotationStatusBadge status={quotation.status} />
                </div>
                <p className="mt-1 text-xs text-t-muted">
                  {formatQuantityText(quotation.quantity, quotation.unit)} ·{" "}
                  {t("msg.q.version", { version: quotation.version })}
                </p>
              </li>
            ))}
          </ul>
          {conversation.my_role === "buyer" && listing.intent === "buy" && (
            <Link
              to="/dashboard/iois/$listingId/quotations"
              params={{ listingId: listing.id }}
              className="mt-3 inline-block text-sm font-medium text-t-primary hover:underline"
            >
              {t("msg.d.allQuotations")}
            </Link>
          )}
        </section>
      )}

      {conversation.offers.length > 0 && (
        <section className="p-4">
          <h3 className="mb-3 text-xs font-medium text-t-muted">{t("offer.d.title")}</h3>
          <div className="rounded-lg border border-t-border p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-t-ink">
                {formatAmount(
                  conversation.offers[0]!.total_amount,
                  conversation.offers[0]!.currency,
                )}
              </span>
              <OfferStatusBadge status={conversation.offers[0]!.status} />
            </div>
            <p className="mt-1 text-xs text-t-muted">
              {formatQuantityText(conversation.offers[0]!.quantity, conversation.offers[0]!.unit)} ·{" "}
              {t("offer.d.rounds", { count: conversation.offers.length })}
            </p>
          </div>
        </section>
      )}

      <section className="p-4">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-t-muted">
            {t("common.status")}
          </span>
          <select
            value={conversation.status}
            disabled={statusChange.isPending}
            onChange={(event) =>
              statusChange.mutate(
                { id: conversation.id, status: event.target.value as InquiryStatus },
                { onSuccess: () => void refreshConversations(queryClient) },
              )
            }
            className={`${wsInput} w-full`}
          >
            {INQUIRY_STATUSES.map((value) => (
              <option key={value} value={value}>
                {statusLabel(value)}
              </option>
            ))}
          </select>
        </label>
        <p className="mt-1.5 text-xs text-t-muted">{t(`inq.hint.${conversation.status}`)}</p>
        {statusChange.error && (
          <p className="mt-2 text-xs text-red-600" role="alert">
            {tx(statusChange.error.message)}
          </p>
        )}
      </section>
    </div>
  );
}
