import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { fieldClass, FormField } from "@/features/marketplace/components/posting-form/form-field";
import {
  updateOrderStatus,
  type OrderDetail,
  type OrderStatus,
} from "@/features/negotiation/api/orders.api";
import { addisToday } from "@/features/negotiation/lib/quotation-form";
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

/**
 * Records one step of an order. Dispatching asks for the transport details and
 * an optional lot trace code; cancelling asks why.
 */
export function OrderStepDialog({
  order,
  to,
  onClose,
}: {
  order: OrderDetail;
  to: OrderStatus;
  onClose: () => void;
}) {
  const { t, tx } = useLanguage();
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const [transporter, setTransporter] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [bags, setBags] = useState("");
  const [arrival, setArrival] = useState("");
  const [traceCode, setTraceCode] = useState("");
  const dispatching = to === "in_transit";
  const cancelling = to === "cancelled";

  const save = useMutation({
    mutationFn: () =>
      updateOrderStatus(order.id, {
        to,
        expected_status: order.status,
        note: note.trim() || null,
        ...(dispatching
          ? {
              dispatch: {
                transporter: transporter.trim() || null,
                vehicle: vehicle.trim() || null,
                bags: bags ? Number(bags) : null,
                expected_arrival: arrival || null,
                trace_code: traceCode.trim() || null,
              },
            }
          : {}),
      }),
    onSuccess: (detail) => {
      queryClient.setQueryData(queryKeys.me.order(order.id), detail);
      onClose();
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.orders });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.inquiries });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.listings });
    },
  });
  const blocked = (cancelling && !note.trim()) || (bags !== "" && !/^\d{1,6}$/.test(bags));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="theme-digital flex max-h-[92dvh] max-w-md flex-col overflow-hidden rounded-2xl border-t-border bg-t-surface text-t-ink">
        <DialogHeader className="text-left">
          <DialogTitle>{t(`order.step.${to}.title` as MessageKey)}</DialogTitle>
          <DialogDescription className="text-t-muted">
            {t(`order.step.${to}.text` as MessageKey, { reference: order.reference })}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto">
          {dispatching && (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t("order.d.transporter")} hint={t("post.optional")}>
                <input
                  value={transporter}
                  maxLength={120}
                  onChange={(event) => setTransporter(event.target.value)}
                  className={fieldClass}
                />
              </FormField>
              <FormField label={t("order.d.vehicle")} hint={t("post.optional")}>
                <input
                  value={vehicle}
                  maxLength={40}
                  onChange={(event) => setVehicle(event.target.value)}
                  className={fieldClass}
                />
              </FormField>
              <FormField label={t("order.d.bags")} hint={t("post.optional")}>
                <input
                  inputMode="numeric"
                  value={bags}
                  onChange={(event) => setBags(event.target.value.replace(/\D/g, ""))}
                  className={fieldClass}
                />
              </FormField>
              <FormField label={t("order.d.arrival")} hint={t("post.optional")}>
                <input
                  type="date"
                  min={addisToday()}
                  value={arrival}
                  onChange={(event) => setArrival(event.target.value)}
                  className={fieldClass}
                />
              </FormField>
              <FormField
                label={t("order.d.traceCode")}
                hint={t("post.optional")}
                help={t("order.d.traceHelp")}
                className="sm:col-span-2"
              >
                <input
                  value={traceCode}
                  maxLength={60}
                  onChange={(event) => setTraceCode(event.target.value)}
                  className={cn(fieldClass, "font-mono")}
                />
              </FormField>
            </div>
          )}
          <label className="block text-sm font-semibold">
            {cancelling ? t("order.d.reason") : t("order.d.note")}
            {!cancelling && (
              <span className="ml-2 text-xs font-normal text-t-muted">{t("post.optional")}</span>
            )}
            <textarea
              rows={3}
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="mt-2 w-full resize-none rounded-xl border border-t-border bg-t-bg p-3 text-sm font-normal outline-none focus:ring-2 focus:ring-t-primary/30"
            />
          </label>
          {cancelling && <p className="text-xs text-t-muted">{t("order.d.cancelNote")}</p>}
          {save.error && (
            <p
              className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
              role="alert"
            >
              {tx(save.error.message)}
            </p>
          )}
        </div>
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
            disabled={blocked || save.isPending}
            onClick={() => save.mutate()}
            className={cn(
              "ank-btn h-11 rounded-xl px-5 text-sm font-bold text-white disabled:opacity-50",
              cancelling ? "bg-red-600" : "bg-t-primary",
              save.isPending && "cursor-wait",
            )}
          >
            {save.isPending ? t("common.sending") : t(`order.step.${to}.confirm` as MessageKey)}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
