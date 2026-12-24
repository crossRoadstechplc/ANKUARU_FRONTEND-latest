import { Link } from "@tanstack/react-router";
import { CircleCheckBig, Mail, Phone } from "lucide-react";

import { unitLabel } from "@/features/marketplace/lib/commodity-labels";
import type { ConversationDetail } from "@/features/negotiation/api/conversations.api";
import type { Order, RevealedContact } from "@/features/negotiation/api/orders.api";
import { formatClock } from "@/features/negotiation/lib/thread-format";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";

import { formatAmount, formatQuantityText } from "./quotation-summary";

/** The order an acceptance made, as a card in the conversation. */
export function OrderEntry({
  order,
  at,
  conversation,
}: {
  order: Order | undefined;
  at: string;
  conversation: ConversationDetail;
}) {
  const { t } = useLanguage();
  if (!order) {
    return (
      <p className="mx-auto max-w-md text-center text-xs text-t-muted">
        {t("order.confirmed")} · {formatClock(at)}
      </p>
    );
  }
  const name = conversation.counterpart?.name ?? t("desk.trader");
  return (
    <div className="flex justify-center">
      <article className="w-full max-w-md rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-sm">
        <header className="flex flex-wrap items-center gap-2">
          <CircleCheckBig className="h-4 w-4 text-emerald-700" aria-hidden />
          <h3 className="min-w-0 flex-1 text-sm font-semibold text-t-ink">
            {t("order.confirmed")}
          </h3>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
            {t(`order.status.${order.status}` as MessageKey)}
          </span>
        </header>
        <p className="mt-1 font-mono text-xs text-t-muted">{order.reference}</p>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <div>
            <dt className="text-xs text-t-muted">{t("quote.quantity")}</dt>
            <dd className="font-medium text-t-ink">
              {formatQuantityText(order.quantity, order.unit)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-t-muted">{t("quote.pricePerUnitPlain")}</dt>
            <dd className="font-medium tabular-nums text-t-ink">
              {formatAmount(order.price_per_unit, order.currency)} / {unitLabel(order.unit)}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-xs text-t-muted">{t("quote.total")}</dt>
            <dd className="text-base font-semibold tabular-nums text-t-ink">
              {formatAmount(order.total_amount, order.currency)}
            </dd>
          </div>
        </dl>
        {/* On wide screens the details panel beside the thread shows the contact instead. */}
        {conversation.contact && (
          <ContactLines
            contact={conversation.contact}
            name={name}
            className="mt-3 border-t border-emerald-200 pt-3 xl:hidden"
          />
        )}
        <p className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-t-muted">
          {t("order.acceptedAt", { time: formatClock(order.accepted_at) })}
          <Link
            to="/dashboard/orders/$orderId"
            params={{ orderId: order.id }}
            className="text-sm font-medium text-t-primary hover:underline"
          >
            {t("order.view")}
          </Link>
        </p>
      </article>
    </div>
  );
}

/** The other trader's phone and email, as links. */
export function ContactLines({
  contact,
  name,
  className,
}: {
  contact: RevealedContact;
  name: string;
  className?: string;
}) {
  const { t } = useLanguage();
  return (
    <div className={className}>
      <p className="text-xs font-medium text-t-muted">{t("order.contactOf", { name })}</p>
      <ul className="mt-1.5 space-y-1 text-sm">
        {contact.phone && (
          <li>
            <a
              href={`tel:${contact.phone}`}
              className="inline-flex items-center gap-2 font-medium text-t-primary hover:underline"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden /> {contact.phone}
            </a>
          </li>
        )}
        {contact.email && (
          <li>
            <a
              href={`mailto:${contact.email}`}
              className="inline-flex items-center gap-2 break-all font-medium text-t-primary hover:underline"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden /> {contact.email}
            </a>
          </li>
        )}
        {!contact.phone && !contact.email && (
          <li className="text-t-muted">{t("order.noContact")}</li>
        )}
      </ul>
    </div>
  );
}
