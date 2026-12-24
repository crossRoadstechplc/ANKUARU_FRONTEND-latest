import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, MessagesSquare, SearchX, Truck } from "lucide-react";
import { useState } from "react";

import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { Avatar, PageHeader, WsCard } from "@/features/dashboard/components/ui/workspace";
import { wsButton } from "@/features/dashboard/components/ui/workspace-styles";
import { inquiryProduct } from "@/features/dashboard/hooks/use-trader-desk";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import {
  fetchOrder,
  type OrderDetail,
  type OrderEvent,
  type OrderStatus,
} from "@/features/negotiation/api/orders.api";
import type { DeliveryTerms } from "@/features/negotiation/api/quotations.api";
import { ContactLines } from "@/features/negotiation/components/order-entry";
import { OrderProgress, OrderStatusBadge } from "@/features/negotiation/components/order-status";
import { OrderStepDialog } from "@/features/negotiation/components/order-step-dialog";
import { QuotationSummary } from "@/features/negotiation/components/quotation-summary";
import { formatClock, formatDayHeading } from "@/features/negotiation/lib/thread-format";
import { ApiRequestError } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/** One order: where it stands, what the viewer can record next, the agreed terms, both sides and the timeline. */
export function OrderDetailPage({ orderId }: { orderId: string }) {
  const { t, tx } = useLanguage();
  const [step, setStep] = useState<OrderStatus | null>(null);
  const query = useQuery({
    queryKey: queryKeys.me.order(orderId),
    queryFn: () => fetchOrder(orderId),
    retry: false,
  });
  const back = { to: "/dashboard/orders", label: t("orders.back") };

  if (query.isPending) {
    return (
      <>
        <PageHeader title={t("order.title")} back={back} />
        <WsCard>
          <TableRowsSkeleton rows={4} label={t("orders.loading")} />
        </WsCard>
      </>
    );
  }
  if (query.error || !query.data) {
    const missing = query.error instanceof ApiRequestError && query.error.status === 404;
    return (
      <>
        <PageHeader title={t("order.title")} back={back} />
        <WsCard>
          <EmptyHint
            icon={SearchX}
            title={missing ? t("api.order_not_found") : t("orders.loadFailed")}
            description={missing ? t("msg.notFoundText") : tx(query.error?.message ?? "")}
            action={
              <Link to="/dashboard/orders" className={emptyHintActionClass}>
                {t("dash.nav.orders")}
              </Link>
            }
          />
        </WsCard>
      </>
    );
  }

  const order = query.data;
  const product = order.listing
    ? (order.listing.product_name ??
      inquiryProduct({ listing_product: order.listing.product }) ??
      order.listing.reference)
    : order.reference;
  const name = order.counterpart?.name ?? t("desk.trader");
  const forward = order.next_steps.filter((value) => value !== "cancelled");
  const canCancel = order.next_steps.includes("cancelled");

  return (
    <>
      <PageHeader
        back={back}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {product}
            <OrderStatusBadge status={order.status} />
          </span>
        }
        subtitle={
          <span className="font-mono">
            {order.reference} · {order.my_role === "buyer" ? t("msg.youBuy") : t("msg.youSell")}
          </span>
        }
        extra={
          <Link
            to="/dashboard/inquiries/$inquiryId"
            params={{ inquiryId: order.inquiry_id }}
            className={wsButton.default}
          >
            <MessagesSquare className="h-4 w-4" aria-hidden /> {t("accept.openConversation")}
          </Link>
        }
      />

      <div className="space-y-6">
        <WsCard>
          <OrderProgress status={order.status} />
          {(forward.length > 0 || canCancel) && (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-t-border pt-4">
              <p className="mr-auto text-sm text-t-muted">{t("order.yourTurn")}</p>
              {forward.map((next, index) => (
                <button
                  key={next}
                  type="button"
                  onClick={() => setStep(next)}
                  className={index === 0 ? wsButton.primary : wsButton.default}
                >
                  {next === "in_transit" && <Truck className="h-4 w-4" aria-hidden />}
                  {t(`order.step.${next}.button` as MessageKey)}
                </button>
              ))}
              {canCancel && (
                <button
                  type="button"
                  onClick={() => setStep("cancelled")}
                  className={cn(wsButton.default, "text-red-700")}
                >
                  {t("order.step.cancelled.button")}
                </button>
              )}
            </div>
          )}
          {forward.length === 0 && !canCancel && waitingText(order, name, t) && (
            <p className="mt-5 border-t border-t-border pt-4 text-sm text-t-muted">
              {waitingText(order, name, t)}
            </p>
          )}
        </WsCard>

        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <WsCard title={t("order.terms")}>
            <QuotationSummary terms={agreedTerms(order)} />
          </WsCard>
          <div className="space-y-6">
            <WsCard title={order.my_role === "buyer" ? t("inq.seller") : t("inq.buyer")}>
              <div className="flex items-center gap-3">
                <Avatar name={name} className="h-10 w-10 text-sm" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-t-ink">{name}</p>
                  {order.counterpart?.verified && (
                    <p className="inline-flex items-center gap-1 text-xs text-emerald-700">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> {t("msg.d.verified")}
                    </p>
                  )}
                </div>
              </div>
              {order.contact && (
                <ContactLines
                  contact={order.contact}
                  name={name}
                  className="mt-4 rounded-lg bg-t-bg p-3"
                />
              )}
            </WsCard>
            <WsCard title={t("order.timeline")}>
              <Timeline events={order.events} />
            </WsCard>
          </div>
        </div>
      </div>

      {step && <OrderStepDialog order={order} to={step} onClose={() => setStep(null)} />}
    </>
  );
}

type Translate = ReturnType<typeof useLanguage>["t"];

/** Whose move it is, when it is not the viewer's. */
function waitingText(order: OrderDetail, name: string, t: Translate) {
  const sellerTurn = ["confirmed", "preparing", "ready_for_dispatch"].includes(order.status);
  const buyerTurn = ["in_transit", "delivered"].includes(order.status);
  if ((sellerTurn && order.my_role === "buyer") || (buyerTurn && order.my_role === "seller")) {
    return t("order.waiting", { name });
  }
  return null;
}

/** The terms frozen on the order: the offer's commercial terms with the quotation's specifications. */
function agreedTerms(order: OrderDetail) {
  const terms = order.terms;
  const offer = (terms["offer"] ?? null) as Record<string, unknown> | null;
  const quotation = (terms["quotation"] ?? null) as Record<string, unknown> | null;
  const source = offer ?? quotation ?? {};
  const text = (value: unknown) => (typeof value === "string" ? value : null);
  return {
    price_per_unit: order.price_per_unit,
    currency: order.currency,
    quantity: order.quantity,
    unit: order.unit,
    total_amount: order.total_amount,
    grade: text(quotation?.["grade"]),
    process: text(quotation?.["process"]),
    origin: text(quotation?.["origin"]),
    harvest_year:
      typeof quotation?.["harvest_year"] === "number" ? quotation["harvest_year"] : null,
    delivery_terms: (text(source["delivery_terms"]) ?? "other") as DeliveryTerms,
    delivery_terms_other: text(source["delivery_terms_other"]),
    delivery_location: text(source["delivery_location"]) ?? "—",
    delivery_date: text(source["delivery_date"]) ?? "—",
    valid_until: text(source["valid_until"]) ?? order.accepted_at,
    delivery_notes: text(quotation?.["delivery_notes"]),
    message: null,
  };
}

function Timeline({ events }: { events: OrderEvent[] }) {
  const { t } = useLanguage();
  return (
    <ol className="space-y-4">
      {[...events].reverse().map((event) => {
        const dispatch = event.details.dispatch;
        const lot = event.details.lot;
        return (
          <li key={event.id} className="relative border-l-2 border-t-border pl-4">
            <span
              aria-hidden
              className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-t-primary"
            />
            <p className="text-sm font-medium text-t-ink">
              {t(`order.status.${event.to_status}` as MessageKey)}
            </p>
            <p className="text-xs text-t-muted">
              {event.actor_name ?? t("desk.trader")} · {formatDayHeading(event.created_at)},{" "}
              {formatClock(event.created_at)}
            </p>
            {dispatch && (
              <dl className="mt-1.5 space-y-0.5 text-xs text-t-ink">
                {dispatch.transporter && (
                  <div>
                    <dt className="inline text-t-muted">{t("order.d.transporter")}: </dt>
                    <dd className="inline">{dispatch.transporter}</dd>
                  </div>
                )}
                {dispatch.vehicle && (
                  <div>
                    <dt className="inline text-t-muted">{t("order.d.vehicle")}: </dt>
                    <dd className="inline">{dispatch.vehicle}</dd>
                  </div>
                )}
                {dispatch.bags && (
                  <div>
                    <dt className="inline text-t-muted">{t("order.d.bags")}: </dt>
                    <dd className="inline">{dispatch.bags}</dd>
                  </div>
                )}
                {dispatch.expected_arrival && (
                  <div>
                    <dt className="inline text-t-muted">{t("order.d.arrival")}: </dt>
                    <dd className="inline">{dispatch.expected_arrival}</dd>
                  </div>
                )}
              </dl>
            )}
            {lot && (
              <p className="mt-1.5 text-xs">
                <span className="text-t-muted">{t("order.d.lot")}: </span>
                <span className="font-mono text-t-ink">{lot.trace_code}</span>
              </p>
            )}
            {event.details.note && (
              <p className="mt-1.5 whitespace-pre-line rounded-lg bg-t-bg px-3 py-2 text-xs text-t-ink">
                {event.details.note}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
