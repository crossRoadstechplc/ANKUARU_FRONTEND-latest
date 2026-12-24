import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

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

import { withdrawQuotation, type Quotation } from "../api/quotations.api";

/** Takes a quotation back. After shortlisting the buyer has invested time, so a reason is required. */
export function WithdrawQuotationDialog({
  quotation,
  open,
  onOpenChange,
}: {
  quotation: Pick<Quotation, "id" | "status">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const needsReason = quotation.status === "shortlisted" || quotation.status === "negotiating";
  const withdraw = useMutation({
    mutationFn: () => withdrawQuotation(quotation.id, reason.trim() || null),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.quotations });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.inquiries });
      onOpenChange(false);
    },
  });
  const blocked = needsReason && !reason.trim();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital max-w-md rounded-2xl border-t-border bg-t-surface text-t-ink">
        <DialogHeader>
          <DialogTitle>{t("quote.withdrawTitle")}</DialogTitle>
          <DialogDescription className="text-t-muted">{t("quote.withdrawText")}</DialogDescription>
        </DialogHeader>
        <label className="block text-sm font-semibold">
          {t("quote.withdrawReason")}
          {!needsReason && (
            <span className="ml-2 text-xs font-normal text-t-muted">{t("post.optional")}</span>
          )}
          <textarea
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="mt-2 w-full resize-none rounded-xl border border-t-border bg-t-bg p-3 text-sm font-normal outline-none focus:ring-2 focus:ring-t-primary/30"
          />
        </label>
        {needsReason && <p className="text-xs text-t-muted">{t("quote.withdrawReasonRequired")}</p>}
        {withdraw.error && (
          <p className="text-xs font-semibold text-red-600" role="alert">
            {withdraw.error.message}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="ank-btn h-11 rounded-xl border border-t-border px-4 text-sm font-semibold"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            disabled={blocked || withdraw.isPending}
            onClick={() => withdraw.mutate()}
            className={cn(
              "ank-btn h-11 rounded-xl bg-red-600 px-4 text-sm font-bold text-white disabled:opacity-50",
              withdraw.isPending && "cursor-wait",
            )}
          >
            {t("quote.withdrawConfirm")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
