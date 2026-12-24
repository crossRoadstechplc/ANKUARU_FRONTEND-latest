import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileSignature, Search, Star } from "lucide-react";
import { useDeferredValue, useEffect, useRef, useState } from "react";

import { PageHeader } from "@/features/dashboard/components/ui/workspace";
import { productName } from "@/features/dashboard/hooks/use-trader-desk";
import { EmptyHint } from "@/features/marketplace/components/empty-state";
import { gradeDisplay } from "@/features/marketplace/lib/commodity-labels";
import { queryKeys } from "@/shared/api/query-keys";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

import {
  fetchRequestQuotations,
  markRequestQuotationsSeen,
  REQUEST_SORTS,
  shortlistQuotation,
  unshortlistQuotation,
  type RequestFilter,
  type RequestQuotation,
  type RequestQuotations,
  type RequestSort,
} from "../api/quotations.api";
import { addisDate } from "../lib/quotation-form";
import { AcceptDialog } from "../components/accept-dialog";
import {
  CompareQuotationsDialog,
  DeclineQuotationDialog,
  QuotationDetailDialog,
  SellerName,
  useRefreshRequest,
} from "../components/request-quotation-dialogs";
import {
  deliveryTermsLabel,
  formatAmount,
  formatQuantityText,
  QuotationStatusBadge,
} from "../components/quotation-summary";

const MAX_COMPARE = 4;

/** Filters shown as chips; a status without quotations is hidden, except All. */
const FILTERS: { value: RequestFilter; label: MessageKey }[] = [
  { value: "all", label: "myq.filter.all" },
  { value: "new", label: "rq.filter.new" },
  { value: "submitted", label: "quote.status.submitted" },
  { value: "shortlisted", label: "quote.status.shortlisted" },
  { value: "negotiating", label: "quote.status.negotiating" },
  { value: "accepted", label: "quote.status.accepted" },
  { value: "declined", label: "quote.status.declined" },
  { value: "withdrawn", label: "quote.status.withdrawn" },
  { value: "expired", label: "quote.status.expired" },
  { value: "unsuccessful", label: "quote.status.unsuccessful" },
];

const DECIDABLE: readonly string[] = ["submitted", "shortlisted", "negotiating"];

/** Every quotation on the buyer's request: compare, shortlist, decline. */
export function RequestQuotationsPage({ listingId }: { listingId: string }) {
  const { t } = useLanguage();
  const [status, setStatus] = useState<RequestFilter>("all");
  const [sort, setSort] = useState<RequestSort>("newest");
  const [searchText, setSearchText] = useState("");
  const search = useDeferredValue(searchText);
  const [selected, setSelected] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const query = { status, sort, search };
  const data = useQuery({
    queryKey: queryKeys.me.requestQuotations(listingId, query),
    queryFn: () => fetchRequestQuotations(listingId, query),
    placeholderData: keepPreviousData,
  });

  // Opening the list counts as having seen every quotation in it, once per visit.
  // The badges stay for this visit; only the counts in My listings refresh.
  const queryClient = useQueryClient();
  const seen = useMutation({
    mutationFn: () => markRequestQuotationsSeen(listingId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.me.listings }),
  });
  const markedSeen = useRef(false);
  const hasNew = (data.data?.summary.new ?? 0) > 0;
  useEffect(() => {
    if (hasNew && !markedSeen.current) {
      markedSeen.current = true;
      seen.mutate();
    }
    // Once, when new quotations first show.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasNew]);

  const items = data.data?.items ?? [];
  const toggleSelected = (id: string) =>
    setSelected((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : current.length < MAX_COMPARE
          ? [...current, id]
          : current,
    );
  const compared = selected
    .map((id) => items.find((item) => item.id === id))
    .filter((item): item is RequestQuotation => Boolean(item));
  const listing = data.data?.listing;
  const title = listing
    ? productName({
        category: listing.category,
        product: listing.product,
        product_name: listing.product_name,
      })
    : t("rq.title");

  return (
    <>
      <PageHeader
        title={t("rq.titleFor", { product: title })}
        subtitle={listing?.reference}
        back={{ to: "/dashboard/iois", label: t("dash.nav.myListings") }}
      />
      {data.isError && (
        <p
          className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
          role="alert"
        >
          {data.error.message}
        </p>
      )}
      {data.data && <RequestSummary data={data.data} />}

      {data.data && (
        <div className="mb-4 space-y-3">
          <div
            role="tablist"
            aria-label={t("myq.filterLabel")}
            className="flex gap-2 overflow-x-auto pb-1"
          >
            {FILTERS.filter(
              (option) =>
                option.value === "all" ||
                option.value === status ||
                (data.data.summary[option.value as keyof RequestQuotations["summary"]] ?? 0) > 0,
            ).map((option) => {
              const count =
                option.value === "all"
                  ? data.data.summary.total
                  : data.data.summary[option.value as keyof RequestQuotations["summary"]];
              return (
                <button
                  key={option.value}
                  type="button"
                  role="tab"
                  aria-selected={status === option.value}
                  onClick={() => setStatus(option.value)}
                  className={cn(
                    "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors",
                    status === option.value
                      ? "border-t-primary bg-t-primary text-white"
                      : "border-t-border text-t-ink hover:border-t-primary",
                  )}
                >
                  {t(option.label)}
                  <span className="tabular-nums opacity-75">{count ?? 0}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">{t("rq.searchLabel")}</span>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-t-muted"
                aria-hidden
              />
              <input
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder={t("rq.searchPlaceholder")}
                className="min-h-11 w-full rounded-lg border border-t-border bg-t-surface pl-9 pr-3 text-sm outline-none focus:border-t-primary focus:ring-4 focus:ring-t-primary/10"
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-t-muted">
              {t("rq.sortLabel")}
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as RequestSort)}
                className="min-h-11 rounded-lg border border-t-border bg-t-surface px-3 text-sm text-t-ink"
              >
                {REQUEST_SORTS.map((option) => (
                  <option key={option} value={option}>
                    {t(`rq.sort.${option}` as MessageKey)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}

      {data.isPending && (
        <div className="space-y-3" aria-busy>
          {[0, 1, 2].map((index) => (
            <div key={index} className="h-20 animate-pulse rounded-2xl bg-t-bg" />
          ))}
        </div>
      )}
      {data.data && items.length === 0 && (
        <EmptyHint
          icon={FileSignature}
          title={data.data.summary.total === 0 ? t("rq.emptyTitle") : t("rq.noMatch")}
          {...(data.data.summary.total === 0 ? { description: t("rq.emptyText") } : {})}
        />
      )}

      {items.length > 0 && (
        <>
          <p className="mb-2 text-xs text-t-muted">{t("rq.compareHint", { n: MAX_COMPARE })}</p>
          <div className="hidden overflow-x-auto rounded-2xl border border-t-border md:block">
            <table className="w-full text-sm">
              <thead className="bg-t-bg/60 text-left text-xs text-t-muted">
                <tr>
                  <th className="w-10 px-3 py-3">
                    <span className="sr-only">{t("rq.compare")}</span>
                  </th>
                  <th className="px-3 py-3 font-medium">{t("rq.seller")}</th>
                  <th className="px-3 py-3 text-right font-medium">
                    {t("quote.pricePerUnitPlain")}
                  </th>
                  <th className="px-3 py-3 text-right font-medium">{t("quote.quantity")}</th>
                  <th className="px-3 py-3 text-right font-medium">{t("quote.total")}</th>
                  <th className="px-3 py-3 font-medium">{t("quote.section.delivery")}</th>
                  <th className="px-3 py-3 font-medium">{t("quote.validUntil")}</th>
                  <th className="px-3 py-3 font-medium">{t("myq.status")}</th>
                  <th className="px-3 py-3">
                    <span className="sr-only">{t("rq.actions")}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-t-border">
                {items.map((quotation) => (
                  <QuotationRow
                    key={quotation.id}
                    quotation={quotation}
                    listingId={listingId}
                    selected={selected.includes(quotation.id)}
                    selectable={selected.length < MAX_COMPARE || selected.includes(quotation.id)}
                    onToggleSelected={() => toggleSelected(quotation.id)}
                    layout="row"
                  />
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-3 md:hidden">
            {items.map((quotation) => (
              <QuotationRow
                key={quotation.id}
                quotation={quotation}
                listingId={listingId}
                selected={selected.includes(quotation.id)}
                selectable={selected.length < MAX_COMPARE || selected.includes(quotation.id)}
                onToggleSelected={() => toggleSelected(quotation.id)}
                layout="card"
              />
            ))}
          </ul>
          {data.data?.truncated && <p className="mt-3 text-xs text-t-muted">{t("rq.truncated")}</p>}
        </>
      )}

      {compared.length > 0 && (
        <div className="sticky bottom-4 z-30 mt-6 flex items-center justify-between gap-3 rounded-2xl border border-t-border bg-t-surface/95 px-4 py-3 shadow-lg backdrop-blur">
          <p className="text-sm text-t-ink">
            {t("rq.selected", { n: compared.length, max: MAX_COMPARE })}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSelected([])}
              className="ank-btn min-h-10 rounded-xl px-3 text-sm font-semibold text-t-muted"
            >
              {t("rq.clear")}
            </button>
            <button
              type="button"
              disabled={compared.length < 2}
              onClick={() => setComparing(true)}
              className="ank-btn min-h-10 rounded-xl bg-t-primary px-4 text-sm font-bold text-white disabled:opacity-50"
            >
              {t("rq.compare")}
            </button>
          </div>
        </div>
      )}
      {listing && (
        <CompareQuotationsDialog
          quotations={compared}
          request={listing}
          open={comparing && compared.length > 1}
          onOpenChange={setComparing}
        />
      )}
    </>
  );
}

/** What the buyer asked for, what is left, and how many sellers answered. */
function RequestSummary({ data }: { data: RequestQuotations }) {
  const { t } = useLanguage();
  const { listing, summary } = data;
  const unit = listing.quantity_unit;
  const facts: [MessageKey, string][] = [];
  if (listing.quantity_amount && unit)
    facts.push(["rq.requested", formatQuantityText(listing.quantity_amount, unit)]);
  else if (listing.quantity) facts.push(["rq.requested", listing.quantity]);
  if (listing.remaining_quantity && unit)
    facts.push(["rq.remaining", formatQuantityText(listing.remaining_quantity, unit)]);
  if (listing.price_amount)
    facts.push(["rq.target", formatAmount(listing.price_amount, listing.price_currency)]);
  if (listing.grade) facts.push(["quote.grade", gradeDisplay(listing.grade)]);
  facts.push(["rq.activeCount", String(summary.active)]);
  return (
    <div className="mb-5 rounded-2xl border border-t-border bg-t-surface p-4">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-t-muted">{t(label)}</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-t-ink">{value}</dd>
          </div>
        ))}
      </dl>
      {!listing.live && (
        <p className="mt-3 rounded-lg bg-t-bg px-3 py-2 text-xs text-t-muted">{t("rq.notLive")}</p>
      )}
    </div>
  );
}

function QuotationRow({
  quotation,
  listingId,
  selected,
  selectable,
  onToggleSelected,
  layout,
}: {
  quotation: RequestQuotation;
  listingId: string;
  selected: boolean;
  selectable: boolean;
  onToggleSelected: () => void;
  layout: "row" | "card";
}) {
  const { t, tx } = useLanguage();
  const [mode, setMode] = useState<"detail" | "decline" | "accept" | null>(null);
  const refresh = useRefreshRequest(listingId);
  const shortlisted = quotation.status === "shortlisted";
  const toggle = useMutation({
    mutationFn: () =>
      shortlisted ? unshortlistQuotation(quotation.id) : shortlistQuotation(quotation.id),
    onSuccess: refresh,
  });
  const decidable = DECIDABLE.includes(quotation.status);
  const canShortlist = quotation.status === "submitted" || shortlisted;
  // Once negotiating, only the latest offer can be accepted, from the conversation.
  const canAccept = quotation.status === "submitted" || shortlisted;

  const check = (
    <input
      type="checkbox"
      checked={selected}
      disabled={!selectable}
      onChange={onToggleSelected}
      aria-label={t("rq.selectToCompare", { seller: quotation.seller_name ?? t("rq.seller") })}
      className="size-4 accent-[var(--t-primary)]"
    />
  );
  const decisions = (
    <>
      {canAccept && (
        <button
          type="button"
          onClick={() => setMode("accept")}
          className="ank-btn min-h-9 rounded-lg bg-t-cta px-3 text-xs font-bold text-white"
        >
          {t("accept.button")}
        </button>
      )}
      {canShortlist && (
        <button
          type="button"
          aria-pressed={shortlisted}
          disabled={toggle.isPending}
          onClick={() => toggle.mutate()}
          className={cn(
            "ank-btn inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold",
            shortlisted
              ? "border-violet-300 bg-violet-50 text-violet-800"
              : "border-t-border text-t-ink",
          )}
        >
          <Star className={cn("size-3.5", shortlisted && "fill-current")} aria-hidden />
          {t(shortlisted ? "rq.shortlisted" : "rq.shortlist")}
        </button>
      )}
      {decidable && (
        <button
          type="button"
          onClick={() => setMode("decline")}
          className="ank-btn min-h-9 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700"
        >
          {t("rq.decline")}
        </button>
      )}
    </>
  );
  const actions = (
    <>
      {decisions}
      <button
        type="button"
        onClick={() => setMode("detail")}
        className="ank-btn min-h-9 rounded-lg px-3 text-xs font-semibold text-t-primary"
      >
        {t("rq.view")}
      </button>
    </>
  );
  const dialogs = (
    <>
      <QuotationDetailDialog
        quotation={quotation}
        open={mode === "detail"}
        onOpenChange={(open) => setMode(open ? "detail" : null)}
        actions={decisions}
      />
      {canAccept && mode === "accept" && (
        <AcceptDialog
          target={{ kind: "quotation", quotation }}
          counterpart={quotation.seller_name ?? t("rq.seller")}
          open
          onOpenChange={(open) => {
            setMode(open ? "accept" : null);
            if (!open) refresh();
          }}
        />
      )}
      {decidable && (
        <DeclineQuotationDialog
          quotation={quotation}
          listingId={listingId}
          open={mode === "decline"}
          onOpenChange={(open) => setMode(open ? "decline" : null)}
        />
      )}
    </>
  );
  const delivery = `${tx(deliveryTermsLabel(quotation.delivery_terms, quotation.delivery_terms_other))} · ${quotation.delivery_date}`;
  const error = toggle.error && (
    <span className="block text-xs font-semibold text-red-600" role="alert">
      {toggle.error.message}
    </span>
  );

  if (layout === "row") {
    return (
      <tr className={cn("align-top", selected && "bg-t-soft/50")}>
        <td className="px-3 py-3">{check}</td>
        <td className="max-w-56 px-3 py-3">
          <SellerName quotation={quotation} />
          <span className="block text-xs text-t-muted">{quotation.delivery_location}</span>
        </td>
        <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
          {formatAmount(quotation.price_per_unit, quotation.currency)}
        </td>
        <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
          {formatQuantityText(quotation.quantity, quotation.unit)}
        </td>
        <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums">
          {formatAmount(quotation.total_amount, quotation.currency)}
        </td>
        <td className="px-3 py-3 text-xs text-t-ink">{delivery}</td>
        <td className="whitespace-nowrap px-3 py-3 text-xs">{addisDate(quotation.valid_until)}</td>
        <td className="px-3 py-3">
          <QuotationStatusBadge status={quotation.status} />
        </td>
        <td className="px-3 py-3">
          <div className="flex justify-end gap-1.5">{actions}</div>
          {error}
          {dialogs}
        </td>
      </tr>
    );
  }
  return (
    <li
      className={cn(
        "rounded-2xl border border-t-border bg-t-surface p-4",
        selected && "border-t-primary",
      )}
    >
      <div className="flex items-start gap-3">
        <span className="pt-1">{check}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SellerName quotation={quotation} />
            <QuotationStatusBadge status={quotation.status} />
          </div>
          <p className="mt-2 text-lg font-semibold tabular-nums text-t-ink">
            {formatAmount(quotation.total_amount, quotation.currency)}
          </p>
          <p className="text-sm text-t-muted">
            {formatAmount(quotation.price_per_unit, quotation.currency)} ×{" "}
            {formatQuantityText(quotation.quantity, quotation.unit)}
          </p>
          <p className="mt-1 text-xs text-t-muted">
            {delivery} · {t("myq.validUntil", { date: addisDate(quotation.valid_until) })}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap justify-end gap-2">{actions}</div>
      {error}
      {dialogs}
    </li>
  );
}
