import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronDown, FileText } from "lucide-react";
import { useState } from "react";

import { PageHeader } from "@/features/dashboard/components/ui/workspace";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import { queryKeys } from "@/shared/api/query-keys";
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

import {
  fetchMyQuotations,
  fetchQuotationUsage,
  type MyQuotation,
  type MyQuotationsFilter,
} from "../api/quotations.api";
import { addisDate } from "../lib/quotation-form";
import {
  formatAmount,
  formatQuantityText,
  QuotationStatusBadge,
  QuotationSummary,
} from "../components/quotation-summary";
import { WithdrawQuotationDialog } from "../components/withdraw-quotation-dialog";

const FILTERS: { value: MyQuotationsFilter; label: MessageKey }[] = [
  { value: null, label: "myq.filter.all" },
  { value: "active", label: "myq.filter.active" },
  { value: "accepted", label: "quote.status.accepted" },
  { value: "declined", label: "quote.status.declined" },
  { value: "withdrawn", label: "quote.status.withdrawn" },
  { value: "expired", label: "quote.status.expired" },
];

const ACTIVE: readonly string[] = ["submitted", "shortlisted", "negotiating"];

/** The quotations a seller sent on buy requests, with today's remaining allowance. */
export function MyQuotationsPage() {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<MyQuotationsFilter>(null);
  const usage = useQuery({ queryKey: queryKeys.me.quotationUsage, queryFn: fetchQuotationUsage });
  const list = useInfiniteQuery({
    queryKey: queryKeys.me.myQuotations(filter),
    queryFn: ({ pageParam }) => fetchMyQuotations(filter, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.next,
  });
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <>
      <PageHeader
        title={t("myq.title")}
        subtitle={t("myq.intro")}
        extra={
          usage.data && (
            <p className="rounded-xl bg-t-bg px-4 py-2 text-sm text-t-muted">
              {t("quote.usage", { remaining: usage.data.remaining, limit: usage.data.limit })}
            </p>
          )
        }
      />
      <div
        role="tablist"
        aria-label={t("myq.filterLabel")}
        className="mb-4 flex gap-2 overflow-x-auto pb-1"
      >
        {FILTERS.map((option) => (
          <button
            key={option.label}
            type="button"
            role="tab"
            aria-selected={filter === option.value}
            onClick={() => setFilter(option.value)}
            className={cn(
              "min-h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors",
              filter === option.value
                ? "border-t-primary bg-t-primary text-white"
                : "border-t-border text-t-ink hover:border-t-primary",
            )}
          >
            {t(option.label)}
          </button>
        ))}
      </div>

      {list.isPending && (
        <div className="space-y-3" aria-busy>
          {[0, 1, 2].map((index) => (
            <div key={index} className="h-24 animate-pulse rounded-2xl bg-t-bg" />
          ))}
        </div>
      )}
      {list.isError && (
        <p
          className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
          role="alert"
        >
          {list.error.message}
        </p>
      )}
      {list.isSuccess && items.length === 0 && (
        <EmptyHint
          icon={FileText}
          title={t("myq.empty")}
          description={t("myq.emptyHint")}
          action={
            <Link to="/explore/offers" className={emptyHintActionClass}>
              {t("myq.browse")}
            </Link>
          }
        />
      )}
      <ul className="space-y-3">
        {items.map((quotation) => (
          <QuotationRow key={quotation.id} quotation={quotation} />
        ))}
      </ul>
      {list.hasNextPage && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            disabled={list.isFetchingNextPage}
            onClick={() => void list.fetchNextPage()}
            className="ank-btn min-h-11 rounded-xl border border-t-border px-5 text-sm font-semibold text-t-ink disabled:opacity-60"
          >
            {list.isFetchingNextPage ? t("common.loading") : t("myq.loadMore")}
          </button>
        </div>
      )}
    </>
  );
}

function QuotationRow({ quotation }: { quotation: MyQuotation }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const active = ACTIVE.includes(quotation.status);
  const detailsId = `quotation-${quotation.id}`;

  return (
    <li className="rounded-2xl border border-t-border bg-t-surface">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-semibold text-t-ink">{quotation.listing_product}</p>
            <QuotationStatusBadge status={quotation.status} />
          </div>
          <p className="mt-0.5 text-xs text-t-muted">
            {quotation.listing_reference}
            {quotation.buyer_name && ` · ${quotation.buyer_name}`}
          </p>
          <p className="mt-2 text-sm text-t-ink">
            <span className="font-semibold tabular-nums">
              {formatAmount(quotation.total_amount, quotation.currency)}
            </span>
            <span className="text-t-muted">
              {" · "}
              {formatQuantityText(quotation.quantity, quotation.unit)}
              {" · "}
              {t("myq.validUntil", { date: addisDate(quotation.valid_until) })}
            </span>
          </p>
          {quotation.version > 1 && (
            <p className="mt-1 text-xs text-t-muted">
              {t("myq.edited", { n: formatNumber(quotation.version - 1) })}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {quotation.listing_live && (
            <Link
              to="/explore/offers/$postId"
              params={{ postId: quotation.listing_id }}
              className="ank-btn inline-flex min-h-10 items-center rounded-xl border border-t-border px-3 text-sm font-semibold text-t-ink"
            >
              {t("myq.viewRequest")}
            </Link>
          )}
          {active && (
            <button
              type="button"
              onClick={() => setWithdrawing(true)}
              className="ank-btn min-h-10 rounded-xl border border-red-200 px-3 text-sm font-semibold text-red-700"
            >
              {t("quote.withdraw")}
            </button>
          )}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={detailsId}
            onClick={() => setOpen((value) => !value)}
            className="ank-btn inline-flex min-h-10 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-t-primary"
          >
            {t("myq.terms")}
            <ChevronDown
              className={cn("size-4 transition-transform", open && "rotate-180")}
              aria-hidden
            />
          </button>
        </div>
      </div>
      {open && (
        <div id={detailsId} className="border-t border-t-border p-4">
          <QuotationSummary terms={quotation} />
          {quotation.withdrawal_reason && (
            <p className="mt-3 text-sm text-t-muted">
              {t("myq.withdrawReason", { reason: quotation.withdrawal_reason })}
            </p>
          )}
        </div>
      )}
      {active && (
        <WithdrawQuotationDialog
          quotation={quotation}
          open={withdrawing}
          onOpenChange={setWithdrawing}
        />
      )}
    </li>
  );
}
