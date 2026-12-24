import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { PackageCheck } from "lucide-react";
import { useState } from "react";

import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { PageHeader, Segmented, WsCard } from "@/features/dashboard/components/ui/workspace";
import { wsInput } from "@/features/dashboard/components/ui/workspace-styles";
import { inquiryProduct } from "@/features/dashboard/hooks/use-trader-desk";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import {
  fetchOrders,
  type OrderListItem,
  type OrderRole,
} from "@/features/negotiation/api/orders.api";
import { OrderStatusBadge } from "@/features/negotiation/components/order-status";
import {
  formatAmount,
  formatQuantityText,
} from "@/features/negotiation/components/quotation-summary";
import { formatEntryTime } from "@/features/negotiation/lib/thread-format";
import { queryKeys } from "@/shared/api/query-keys";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";

const STATUS_FILTERS = [
  "active",
  "all",
  "confirmed",
  "preparing",
  "ready_for_dispatch",
  "in_transit",
  "delivered",
  "completed",
  "cancelled",
] as const;

/** Every order the trader is in, as buyer or seller: a table on desktop, cards on phones. */
export function OrdersPage() {
  const { t, tx } = useLanguage();
  const [role, setRole] = useState<OrderRole>("all");
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]>("active");
  const list = useQuery({
    queryKey: queryKeys.me.orderList(role, status),
    queryFn: () => fetchOrders(role, status),
    placeholderData: (previous) => previous,
  });
  const rows = list.data ?? [];

  return (
    <>
      <PageHeader title={t("dash.nav.orders")} subtitle={t("orders.intro")} />
      <WsCard flush>
        <div className="flex flex-col gap-3 border-b border-t-border p-4 sm:flex-row sm:items-center">
          <Segmented
            label={t("orders.roleLabel")}
            value={role}
            onChange={setRole}
            options={[
              { value: "all", label: t("msg.role.all") },
              { value: "buying", label: t("msg.role.buyer") },
              { value: "selling", label: t("msg.role.seller") },
            ]}
          />
          <label className="sm:ml-auto">
            <span className="sr-only">{t("ml.filterByStatus")}</span>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as typeof status)}
              className={`${wsInput} w-full sm:w-48`}
            >
              {STATUS_FILTERS.map((value) => (
                <option key={value} value={value}>
                  {value === "active"
                    ? t("orders.filter.active")
                    : value === "all"
                      ? t("orders.filter.all")
                      : t(`order.status.${value}` as MessageKey)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {list.isPending ? (
          <div className="p-5">
            <TableRowsSkeleton rows={4} label={t("orders.loading")} />
          </div>
        ) : list.error ? (
          <p className="p-8 text-center text-sm font-medium text-red-600" role="alert">
            {tx(list.error.message)}
          </p>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyHint
              icon={PackageCheck}
              title={status === "active" && role === "all" ? t("orders.none") : t("orders.noMatch")}
              description={t("orders.noneText")}
              action={
                <Link to="/dashboard/inquiries" className={emptyHintActionClass}>
                  {t("msg.all")}
                </Link>
              }
            />
          </div>
        ) : (
          <>
            <ul className="divide-y divide-t-border md:hidden">
              {rows.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="ws-table w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="text-xs text-t-muted">
                    <th className="px-5 py-3 font-medium">{t("orders.col.order")}</th>
                    <th className="px-3 py-3 font-medium">{t("orders.col.with")}</th>
                    <th className="px-3 py-3 text-right font-medium">{t("quote.quantity")}</th>
                    <th className="px-3 py-3 text-right font-medium">{t("quote.total")}</th>
                    <th className="px-3 py-3 font-medium">{t("common.status")}</th>
                    <th className="px-5 py-3 text-right font-medium">{t("orders.col.updated")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((order) => (
                    <OrderRow key={order.id} order={order} />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </WsCard>
    </>
  );
}

function useOrderText(order: OrderListItem) {
  const { t } = useLanguage();
  const product =
    inquiryProduct({ listing_product: order.listing_product }) ?? order.listing_reference;
  const counterpart =
    (order.my_role === "buyer" ? order.seller_name : order.buyer_name) ?? t("desk.trader");
  const side = order.my_role === "buyer" ? t("msg.youBuy") : t("msg.youSell");
  return { product, counterpart, side };
}

function OrderRow({ order }: { order: OrderListItem }) {
  const { product, counterpart, side } = useOrderText(order);
  return (
    <tr>
      <td className="px-5 py-3">
        <Link
          to="/dashboard/orders/$orderId"
          params={{ orderId: order.id }}
          className="font-medium text-t-ink hover:text-t-primary"
        >
          {product}
        </Link>
        <span className="block font-mono text-xs text-t-muted">{order.reference}</span>
      </td>
      <td className="px-3 py-3">
        <span className="block truncate text-t-ink">{counterpart}</span>
        <span className="block text-xs text-t-muted">{side}</span>
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
        {formatQuantityText(order.quantity, order.unit)}
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-right font-medium tabular-nums">
        {formatAmount(order.total_amount, order.currency)}
      </td>
      <td className="px-3 py-3">
        <OrderStatusBadge status={order.status} />
      </td>
      <td className="whitespace-nowrap px-5 py-3 text-right text-xs text-t-muted">
        {formatEntryTime(order.updated_at)}
      </td>
    </tr>
  );
}

function OrderCard({ order }: { order: OrderListItem }) {
  const { product, counterpart, side } = useOrderText(order);
  return (
    <li>
      <Link
        to="/dashboard/orders/$orderId"
        params={{ orderId: order.id }}
        className="block px-4 py-3 hover:bg-t-bg"
      >
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0">
            <span className="block truncate font-medium text-t-ink">{product}</span>
            <span className="block truncate text-xs text-t-muted">
              {side} · {counterpart}
            </span>
          </span>
          <OrderStatusBadge status={order.status} />
        </span>
        <span className="mt-2 flex items-baseline justify-between gap-3 text-sm">
          <span className="tabular-nums text-t-muted">
            {formatQuantityText(order.quantity, order.unit)}
          </span>
          <span className="font-semibold tabular-nums text-t-ink">
            {formatAmount(order.total_amount, order.currency)}
          </span>
        </span>
        <span className="mt-1 block font-mono text-[11px] text-t-muted">{order.reference}</span>
      </Link>
    </li>
  );
}
