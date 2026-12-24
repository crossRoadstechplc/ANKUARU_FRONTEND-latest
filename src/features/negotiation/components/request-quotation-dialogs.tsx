import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck } from "lucide-react";
import { useState } from "react";

import { gradeDisplay, processLabel } from "@/features/marketplace/lib/commodity-labels";
import type { CoffeeProcess } from "@/features/marketplace/types/commodity";
import { queryKeys } from "@/shared/api/query-keys";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { formatDate } from "@/shared/i18n/translate";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

import {
  declineQuotation,
  fetchQuotationRevisions,
  type RequestQuotation,
  type RequestQuotations,
} from "../api/quotations.api";
import { addisDate } from "../lib/quotation-form";
import {
  deliveryTermsLabel,
  formatAmount,
  formatQuantityText,
  QuotationStatusBadge,
  QuotationSummary,
} from "./quotation-summary";

/** Refreshes everything that shows this request's quotations. */
export function useRefreshRequest(listingId: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.me.requestQuotations(listingId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.me.listings });
    void queryClient.invalidateQueries({ queryKey: queryKeys.me.listingQuotations(listingId) });
  };
}

export function SellerName({ quotation }: { quotation: RequestQuotation }) {
  const { t } = useLanguage();
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <span className="truncate font-semibold text-t-ink">
        {quotation.seller_name ?? t("rq.seller")}
      </span>
      {quotation.seller_verified && (
        <BadgeCheck className="size-4 shrink-0 text-t-success" aria-label={t("card.verified")} />
      )}
      {quotation.is_new && (
        <span className="rounded-full bg-t-cta px-1.5 py-px text-[10px] font-bold uppercase text-white">
          {t("rq.new")}
        </span>
      )}
    </span>
  );
}

/** One quotation in full, with the seller's standing and every earlier version. */
export function QuotationDetailDialog({
  quotation,
  open,
  onOpenChange,
  actions,
}: {
  quotation: RequestQuotation;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions: React.ReactNode;
}) {
  const { t } = useLanguage();
  const history = useQuery({
    queryKey: ["me", "quotations", "revisions", quotation.id, quotation.version],
    queryFn: () => fetchQuotationRevisions(quotation.id),
    enabled: open && quotation.version > 1,
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital flex max-h-[92dvh] max-w-xl flex-col overflow-hidden rounded-2xl border-t-border bg-t-surface text-t-ink">
        <DialogHeader className="text-left">
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <SellerName quotation={quotation} />
            <QuotationStatusBadge status={quotation.status} />
          </DialogTitle>
          <DialogDescription className="text-t-muted">
            {t(`rq.tier.${quotation.seller_tier}` as MessageKey)} ·{" "}
            {t("rq.memberSince", { date: formatDate(quotation.seller_member_since) })}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto">
          <QuotationSummary terms={quotation} />
          {quotation.version > 1 && (
            <section>
              <h3 className="mb-2 text-sm font-semibold">
                {t("rq.history", { n: quotation.version - 1 })}
              </h3>
              {history.isPending && <p className="text-sm text-t-muted">{t("common.loading")}</p>}
              <ol className="space-y-2">
                {history.data?.slice(1).map((revision) => (
                  <li
                    key={revision.version}
                    className="rounded-lg bg-t-bg px-3 py-2 text-xs text-t-muted"
                  >
                    <span className="font-semibold text-t-ink">
                      {t("quote.versionLine", { version: revision.version })}
                    </span>
                    {" · "}
                    {formatDate(revision.created_at)}
                    {" · "}
                    {formatAmount(
                      String(revision.snapshot["price_per_unit"]),
                      String(revision.snapshot["currency"]),
                    )}
                    {" × "}
                    {formatQuantityText(
                      String(revision.snapshot["quantity"]),
                      String(revision.snapshot["unit"]),
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-3">{actions}</div>
      </DialogContent>
    </Dialog>
  );
}

/** Declining is final: the seller cannot quote on this request again. */
export function DeclineQuotationDialog({
  quotation,
  listingId,
  open,
  onOpenChange,
}: {
  quotation: RequestQuotation;
  listingId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useLanguage();
  const refresh = useRefreshRequest(listingId);
  const [reason, setReason] = useState("");
  const decline = useMutation({
    mutationFn: () => declineQuotation(quotation.id, reason.trim() || null),
    onSuccess: () => {
      refresh();
      onOpenChange(false);
    },
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital max-w-md rounded-2xl border-t-border bg-t-surface text-t-ink">
        <DialogHeader>
          <DialogTitle>
            {t("rq.declineTitle", { seller: quotation.seller_name ?? t("rq.seller") })}
          </DialogTitle>
          <DialogDescription className="text-t-muted">{t("rq.declineText")}</DialogDescription>
        </DialogHeader>
        <label className="block text-sm font-semibold">
          {t("rq.declineReason")}
          <span className="ml-2 text-xs font-normal text-t-muted">{t("post.optional")}</span>
          <textarea
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t("rq.declinePlaceholder")}
            className="mt-2 w-full resize-none rounded-xl border border-t-border bg-t-bg p-3 text-sm font-normal outline-none focus:ring-2 focus:ring-t-primary/30"
          />
        </label>
        {decline.error && (
          <p className="text-xs font-semibold text-red-600" role="alert">
            {decline.error.message}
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
            disabled={decline.isPending}
            onClick={() => decline.mutate()}
            className="ank-btn h-11 rounded-xl bg-red-600 px-4 text-sm font-bold text-white disabled:opacity-50"
          >
            {t("rq.declineConfirm")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type CompareRow = {
  label: MessageKey;
  value: (quotation: RequestQuotation) => string;
  /** The ids of the quotations that do best on this row, highlighted. */
  best?: (quotations: RequestQuotation[]) => Set<string>;
  /** Whether a value differs from what the buyer asked for. */
  differs?: (quotation: RequestQuotation) => boolean;
};

function lowest(by: (quotation: RequestQuotation) => number) {
  return (quotations: RequestQuotation[]) => {
    const min = Math.min(...quotations.map(by));
    return new Set(quotations.filter((quotation) => by(quotation) === min).map((q) => q.id));
  };
}

/** Up to four quotations side by side: the best price and earliest delivery stand out. */
export function CompareQuotationsDialog({
  quotations,
  request,
  open,
  onOpenChange,
}: {
  quotations: RequestQuotation[];
  request: RequestQuotations["listing"];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, tx } = useLanguage();
  const rows: CompareRow[] = [
    {
      label: "quote.pricePerUnitPlain",
      value: (q) => formatAmount(q.price_per_unit, q.currency),
      best: lowest((q) => Number(q.price_per_unit)),
    },
    { label: "quote.quantity", value: (q) => formatQuantityText(q.quantity, q.unit) },
    { label: "quote.total", value: (q) => formatAmount(q.total_amount, q.currency) },
    {
      label: "quote.grade",
      value: (q) => (q.grade ? gradeDisplay(q.grade) : "—"),
      differs: (q) =>
        Boolean(
          request.grade && q.grade && normalizeGrade(q.grade) !== normalizeGrade(request.grade),
        ),
    },
    {
      label: "quote.process",
      value: (q) => (q.process ? processLabel(q.process as CoffeeProcess) : "—"),
      differs: (q) =>
        Boolean(
          request.process && q.process && q.process.toLowerCase() !== request.process.toLowerCase(),
        ),
    },
    { label: "quote.origin", value: (q) => q.origin ?? "—" },
    { label: "quote.harvestYear", value: (q) => (q.harvest_year ? String(q.harvest_year) : "—") },
    {
      label: "quote.deliveryTerms",
      value: (q) => tx(deliveryTermsLabel(q.delivery_terms, q.delivery_terms_other)),
    },
    { label: "quote.deliveryLocation", value: (q) => q.delivery_location },
    {
      label: "quote.deliveryDate",
      value: (q) => q.delivery_date,
      best: lowest((q) => Date.parse(q.delivery_date)),
    },
    { label: "quote.validUntil", value: (q) => addisDate(q.valid_until) },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital flex max-h-[92dvh] max-w-5xl flex-col overflow-hidden rounded-2xl border-t-border bg-t-surface text-t-ink">
        <DialogHeader className="text-left">
          <DialogTitle>{t("rq.compareTitle", { n: quotations.length })}</DialogTitle>
          <DialogDescription className="text-t-muted">{t("rq.compareText")}</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[36rem] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 w-36 bg-t-surface" />
                {quotations.map((quotation) => (
                  <th
                    key={quotation.id}
                    scope="col"
                    className="border-b border-t-border px-3 py-2 text-left align-top"
                  >
                    <SellerName quotation={quotation} />
                    <span className="mt-1 block">
                      <QuotationStatusBadge status={quotation.status} />
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const best =
                  row.best && quotations.length > 1 ? row.best(quotations) : new Set<string>();
                return (
                  <tr key={row.label}>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-b border-t-border bg-t-surface px-3 py-2 text-left font-normal text-t-muted"
                    >
                      {t(row.label)}
                    </th>
                    {quotations.map((quotation) => (
                      <td
                        key={quotation.id}
                        className={cn(
                          "border-b border-t-border px-3 py-2 align-top tabular-nums text-t-ink",
                          best.has(quotation.id) && "bg-emerald-50 font-semibold text-emerald-900",
                        )}
                      >
                        {row.value(quotation)}
                        {row.differs?.(quotation) && (
                          <span className="mt-0.5 block text-xs font-semibold text-amber-700">
                            {t("quote.differs")}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-t-surface px-3 py-2 text-left align-top font-normal text-t-muted"
                >
                  {t("quote.message")}
                </th>
                {quotations.map((quotation) => (
                  <td
                    key={quotation.id}
                    className="px-3 py-2 align-top text-xs leading-5 text-t-ink"
                  >
                    <p className="line-clamp-6 whitespace-pre-line">{quotation.message ?? "—"}</p>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Telegram imports write "G1", the web form "1". */
function normalizeGrade(grade: string) {
  return grade.replace(/^g(rade)?\s*/i, "").toUpperCase();
}
