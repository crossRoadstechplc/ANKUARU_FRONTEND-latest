import { Check } from "lucide-react";

import type { OrderStatus } from "@/features/negotiation/api/orders.api";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

const STYLE: Record<OrderStatus, string> = {
  confirmed: "bg-sky-50 text-sky-800 ring-sky-200",
  preparing: "bg-amber-50 text-amber-800 ring-amber-200",
  ready_for_dispatch: "bg-amber-50 text-amber-800 ring-amber-200",
  in_transit: "bg-violet-50 text-violet-800 ring-violet-200",
  delivered: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  completed: "bg-emerald-100 text-emerald-900 ring-emerald-300",
  cancelled: "bg-red-50 text-red-700 ring-red-200",
  disputed: "bg-red-50 text-red-700 ring-red-200",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useLanguage();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        STYLE[status],
      )}
    >
      {t(`order.status.${status}` as MessageKey)}
    </span>
  );
}

/** The usual path of an order, in order. */
export const ORDER_PATH: OrderStatus[] = [
  "confirmed",
  "preparing",
  "ready_for_dispatch",
  "in_transit",
  "delivered",
  "completed",
];

/** Where the order is on its way; a cancelled or disputed order shows its badge instead. */
export function OrderProgress({ status }: { status: OrderStatus }) {
  const { t } = useLanguage();
  const current = ORDER_PATH.indexOf(status);
  if (current < 0) return <OrderStatusBadge status={status} />;
  return (
    <ol aria-label={t("order.progress")} className="grid grid-cols-3 gap-y-4 sm:grid-cols-6">
      {ORDER_PATH.map((step, index) => {
        const done = index < current || status === "completed";
        const active = index === current && status !== "completed";
        return (
          <li
            key={step}
            aria-current={active ? "step" : undefined}
            className="flex flex-col items-center gap-1.5 text-center"
          >
            <span
              className={cn(
                "grid h-8 w-8 place-items-center rounded-full border text-xs font-semibold",
                done && "border-t-primary bg-t-primary text-white",
                active && "border-t-primary bg-t-surface text-t-primary ring-4 ring-t-primary/15",
                !done && !active && "border-t-border bg-t-surface text-t-muted",
              )}
            >
              {done ? <Check className="h-4 w-4" aria-hidden /> : index + 1}
            </span>
            <span
              className={cn(
                "text-xs leading-4",
                active ? "font-semibold text-t-ink" : done ? "text-t-ink" : "text-t-muted",
              )}
            >
              {t(`order.status.${step}` as MessageKey)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
