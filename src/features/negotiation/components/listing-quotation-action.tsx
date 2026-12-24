import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";

import type { MarketPost } from "@/features/marketplace/types/commodity";
import { queryKeys } from "@/shared/api/query-keys";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { useLanguage } from "@/shared/i18n/use-language";

import {
  fetchListingQuotations,
  type ListingQuotations,
  type Quotation,
} from "../api/quotations.api";
import { QuotationStatusBadge, QuotationSummary } from "./quotation-summary";
import { WithdrawQuotationDialog } from "./withdraw-quotation-dialog";

// The form loads only when a seller is about to quote.
export const loadQuotationDialog = () => import("./quotation-dialog");
const QuotationDialog = lazy(() =>
  loadQuotationDialog().then((module) => ({ default: module.QuotationDialog })),
);

const LIVE: readonly string[] = ["submitted", "shortlisted", "negotiating", "accepted", "declined"];
const ACTIVE: readonly string[] = ["submitted", "shortlisted", "negotiating"];

export type QuotationAction = {
  label: string;
  /** Shown above the button: why it is disabled, or what happens next. */
  hint?: string | undefined;
  /** How many quotations the request has, when sellers may see it. */
  countText?: string | undefined;
  disabled: boolean;
  /** Whether "Ask the buyer a question" shows beside it; never on the trader's own request. */
  canAsk: boolean;
  onClick: () => void;
  /** Dialogs to render once on the page. */
  dialogs: React.ReactNode;
};

/**
 * The quotation button on a buy request, by what the signed-in trader may do:
 * submit, edit, view, or why not. Null when it does not apply (a sell offer,
 * signed out, still loading, or verification needed, which the page handles).
 */
export function useQuotationAction(post: MarketPost, enabled: boolean): QuotationAction | null {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"form" | "view" | "withdraw" | null>(null);
  const [formKey, setFormKey] = useState(0);
  const query = useQuery({
    queryKey: queryKeys.me.listingQuotations(post.id),
    queryFn: () => fetchListingQuotations(post.id),
    enabled: enabled && post.intent === "buy",
    staleTime: 30_000,
  });
  const state = query.data;
  if (!enabled || post.intent !== "buy" || !state) return null;

  const current = state.items.find((item) => LIVE.includes(item.status));
  const latest = state.items[0];
  const openForm = () => {
    void loadQuotationDialog();
    setFormKey((key) => key + 1);
    setMode("form");
  };
  const close = (open: boolean) => {
    if (!open) setMode(null);
  };

  const dialogs = (
    <>
      {mode === "form" && (
        <Suspense fallback={null}>
          <QuotationDialog
            key={formKey}
            post={post}
            state={state}
            current={state.viewer_state === "editable" ? current : undefined}
            open
            onOpenChange={close}
          />
        </Suspense>
      )}
      {current && (
        <ViewQuotationDialog
          quotation={current}
          state={state}
          open={mode === "view"}
          onOpenChange={close}
          onEdit={openForm}
          onWithdraw={() => setMode("withdraw")}
        />
      )}
      {current && ACTIVE.includes(current.status) && (
        <WithdrawQuotationDialog
          quotation={current}
          open={mode === "withdraw"}
          onOpenChange={close}
        />
      )}
    </>
  );

  const count = state.quotation_count;
  const countText =
    count === null || state.viewer_state === "owner"
      ? undefined
      : count === 0
        ? t("quote.countNone")
        : count === 1
          ? t("quote.countOne")
          : t("quote.countMany", { n: count });
  const base = { countText, dialogs, disabled: false, canAsk: true, onClick: openForm };

  switch (state.viewer_state) {
    case "can_submit":
      return {
        ...base,
        label: t("offer.submitQuotation"),
        hint:
          latest?.status === "withdrawn"
            ? t("quote.previousWithdrawn")
            : latest?.status === "expired"
              ? t("quote.previousExpired")
              : undefined,
      };
    case "editable":
      return {
        ...base,
        label: t("quote.action.view"),
        hint: t("quote.hint.editable"),
        onClick: () => setMode("view"),
      };
    case "in_review":
      return {
        ...base,
        label: t("quote.action.view"),
        hint: t("quote.hint.inReview"),
        onClick: () => setMode("view"),
      };
    case "accepted":
      return {
        ...base,
        label: t("quote.action.view"),
        hint: t("quote.hint.accepted"),
        onClick: () => setMode("view"),
      };
    case "declined":
      return {
        ...base,
        label: t("quote.action.view"),
        hint: t("quote.hint.declined"),
        onClick: () => setMode("view"),
      };
    case "limit_reached":
      return {
        ...base,
        label: t("quote.action.limit"),
        hint: t("quote.hint.limit"),
        disabled: true,
      };
    case "fulfilled":
      return { ...base, label: t("quote.action.fulfilled"), disabled: true };
    case "closed":
      return { ...base, label: t("quote.action.closed"), disabled: true };
    case "role_not_allowed":
      return {
        ...base,
        label: t("quote.action.roleNotAllowed"),
        hint: t("quote.hint.roleNotAllowed"),
        disabled: true,
      };
    case "owner":
      return {
        ...base,
        label: t("rq.viewQuotations"),
        hint: count === 1 ? t("quote.ownerCountOne") : t("quote.ownerCountMany", { n: count ?? 0 }),
        canAsk: false,
        onClick: () =>
          void navigate({
            to: "/dashboard/iois/$listingId/quotations",
            params: { listingId: post.id },
          }),
      };
    default:
      return null;
  }
}

/** The seller's quotation as the buyer sees it, with edit and withdraw while those are allowed. */
function ViewQuotationDialog({
  quotation,
  state,
  open,
  onOpenChange,
  onEdit,
  onWithdraw,
}: {
  quotation: Quotation;
  state: ListingQuotations;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  onWithdraw: () => void;
}) {
  const { t } = useLanguage();
  const editable = state.viewer_state === "editable";
  const active = ACTIVE.includes(quotation.status);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital flex max-h-[92dvh] max-w-xl flex-col overflow-hidden rounded-2xl border-t-border bg-t-surface text-t-ink">
        <DialogHeader className="text-left">
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {t("quote.title.view")}
            <QuotationStatusBadge status={quotation.status} />
          </DialogTitle>
          <DialogDescription className="text-t-muted">
            {t("quote.versionLine", { version: quotation.version })}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <QuotationSummary terms={quotation} />
        </div>
        {(editable || active) && (
          <div className="flex flex-wrap justify-end gap-3">
            {active && (
              <button
                type="button"
                onClick={onWithdraw}
                className="ank-btn h-11 rounded-xl border border-red-200 px-4 text-sm font-semibold text-red-700"
              >
                {t("quote.withdraw")}
              </button>
            )}
            {editable && (
              <button
                type="button"
                onPointerEnter={() => void loadQuotationDialog()}
                onClick={onEdit}
                className="ank-btn h-11 rounded-xl bg-t-primary px-4 text-sm font-bold text-white"
              >
                {t("quote.action.edit")}
              </button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
