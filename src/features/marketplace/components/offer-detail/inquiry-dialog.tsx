import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";

import { createInquiry } from "@/features/marketplace/api/marketplace.api";
import { inquirySchema, type InquiryValues } from "@/features/marketplace/schemas/inquiry.schema";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { queryKeys } from "@/shared/api/query-keys";
import { token, track } from "@/shared/lib/analytics";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { useLanguage } from "@/shared/i18n/use-language";

/** Sends the trader an inquiry about this listing. */
export function InquiryDialog({
  post,
  title,
  open,
  onOpenChange,
}: {
  post: MarketPost;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, tx } = useLanguage();
  const queryClient = useQueryClient();
  const form = useForm<InquiryValues>({
    resolver: zodResolver(inquirySchema),
    defaultValues: {
      message: t("inquiry.defaultMessage", { product: post.productName }),
    },
  });
  const send = useMutation({
    mutationFn: ({ message }: InquiryValues) => createInquiry(post.id, message),
    onSuccess: () => {
      // The API accepted the inquiry (or quotation): a trade lead. Never the message itself.
      track("generate_lead", {
        listing_intent: post.intent,
        item_category: token(post.categoryId),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.inquiries });
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.dashboardAll });
    },
  });
  const error = form.formState.errors.message?.message ?? send.error?.message;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital max-w-sm rounded-2xl border-t-border bg-t-surface text-t-ink">
        <DialogHeader>
          <DialogTitle>{send.isSuccess ? t("inquiry.sent") : title}</DialogTitle>
          <DialogDescription className="text-t-muted">
            {send.isSuccess
              ? t("inquiry.sentText")
              : t("inquiry.ask")}
          </DialogDescription>
        </DialogHeader>
        {send.isSuccess ? (
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="ank-btn h-11 rounded-xl bg-t-primary text-sm font-semibold text-white"
          >
            {t("common.done")}
          </button>
        ) : (
          <form
            className="space-y-3"
            noValidate
            onSubmit={(event) => void form.handleSubmit((values) => send.mutate(values))(event)}
          >
            <label className="block text-sm font-semibold">
              {t("common.message")}
              <textarea
                rows={5}
                aria-invalid={Boolean(form.formState.errors.message)}
                className="mt-2 w-full resize-none rounded-xl border border-t-border bg-t-bg p-3 text-sm font-normal outline-none focus:ring-2 focus:ring-t-primary/30"
                {...form.register("message")}
              />
            </label>
            {error && (
              <p className="text-xs font-semibold text-red-600" role="alert">
                {tx(error)}
              </p>
            )}
            <button
              type="submit"
              disabled={send.isPending}
              className="ank-btn h-11 w-full rounded-xl bg-t-cta text-sm font-bold text-white disabled:cursor-wait disabled:opacity-60"
            >
              {send.isPending ? t("common.sending") : t("inquiry.send")}
            </button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
