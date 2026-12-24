import { getRouteApi, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  LayoutGrid,
  List,
  MessageSquare,
  PackagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { useSession } from "@/features/auth/hooks/use-session";
import { ListingsTable } from "@/features/dashboard/components/listings-table";
import {
  QuotationCountLine,
  RequestQuotationsCallout,
} from "@/features/negotiation/components/request-quotation-counts";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import {
  IntentTag,
  PageHeader,
  Segmented,
  StatusTag,
  WsCard,
} from "@/features/dashboard/components/ui/workspace";
import { wsButton, wsInput } from "@/features/dashboard/components/ui/workspace-styles";
import { formatDashDate, type UserIoiRow } from "@/features/dashboard/data/dashboard";
import {
  counterpartName,
  useMyInquiries,
  useMyListingRows,
} from "@/features/dashboard/hooks/use-trader-desk";
import { useTraderUiStore } from "@/features/dashboard/stores/trader-ui-store";
import { EditListingDialog } from "@/features/dashboard/components/edit-listing-dialog";
import {
  closeMyListing,
  deleteMyListing,
  publishMyListing,
  type ListingRecord,
} from "@/features/marketplace/api/marketplace.api";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import { reportListingsSaved } from "@/features/marketplace/lib/listing-analytics";
import type { PostIntent } from "@/features/marketplace/types/commodity";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/shared/components/ui/sheet";
import { queryKeys } from "@/shared/api/query-keys";
import { downloadCsv, toCsv } from "@/shared/lib/csv";
import { cn } from "@/shared/lib/utils";
import { formatNumber } from "@/shared/i18n/translate";
import type { MessageKey } from "@/shared/i18n/use-language";
import { unitLabel } from "@/features/marketplace/lib/commodity-labels";
import { useLanguage } from "@/shared/i18n/use-language";
import { categoryLabel } from "@/features/marketplace/lib/commodity-labels";
import type { CategoryId } from "@/features/marketplace/types/commodity";

const route = getRouteApi("/dashboard/iois");

type StatusGroup = "all" | "live" | "review" | "ended";
/** How many listings a page may show; the trader picks one, remembered on this device. */
const PAGE_SIZES = [10, 20, 50] as const;

const GROUPS: Record<Exclude<StatusGroup, "all">, string[]> = {
  live: ["Active", "Closing Soon"],
  review: ["Draft", "Pending Review", "Flagged", "Rejected"],
  ended: ["Closed", "Expired"],
};

const inGroup = (row: UserIoiRow, group: StatusGroup) =>
  group === "all" || GROUPS[group].includes(row.status);

export function MyListingsPage() {
  const { t, tx, tp } = useLanguage();
  const { rows, listings, isPending, isFetching, error, refetch } = useMyListingRows();
  const user = useSession().user;
  const canPublish = Boolean(user?.verified && user.phone_verified);
  const queryClient = useQueryClient();
  const publishMutation = useMutation({
    mutationFn: publishMyListing,
    onSuccess: async (listing) => {
      // A draft (often a guest's, or saved before verification) sent live or to review.
      reportListingsSaved([listing], "my_listings");
      await queryClient.invalidateQueries({ queryKey: queryKeys.me.listings });
      await queryClient.invalidateQueries({ queryKey: queryKeys.me.dashboardAll });
      await queryClient.invalidateQueries({ queryKey: queryKeys.listings.all });
    },
  });
  const search = route.useSearch();
  const navigate = useNavigate({ from: "/dashboard/iois" });
  const view = useTraderUiStore((state) => state.listingsView);
  const setView = useTraderUiStore((state) => state.setListingsView);
  const savedPerPage = useTraderUiStore((state) => state.listingsPerPage);
  const setPerPage = useTraderUiStore((state) => state.setListingsPerPage);
  const pageSize = (PAGE_SIZES as readonly number[]).includes(savedPerPage) ? savedPerPage : 10;
  const listTop = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<StatusGroup>("all");
  const [intent, setIntent] = useState<"all" | PostIntent>("all");
  const [page, setPage] = useState(1);

  /** Keeps the details drawer in the URL, so it can be linked to. */
  const setSearch = (next: { listing?: string | null }) =>
    void navigate({
      search: (previous) => {
        const listing = next.listing === undefined ? previous.listing : next.listing;
        return {
          ...(previous.intent ? { intent: previous.intent } : {}),
          ...(listing ? { listing } : {}),
        };
      },
      replace: true,
    });

  const openListing = (row: UserIoiRow) => setSearch({ listing: row.id });

  const filteredRows = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return rows
      .filter(
        (row) =>
          (!needle ||
            row.product.toLocaleLowerCase().includes(needle) ||
            row.reference.toLocaleLowerCase().includes(needle)) &&
          inGroup(row, group) &&
          (intent === "all" || row.intent === intent),
      )
      .sort((a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime());
  }, [rows, query, group, intent]);

  const count = (g: StatusGroup) => rows.filter((row) => inGroup(row, g)).length;
  const hasFilters = query.trim() !== "" || group !== "all" || intent !== "all";
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  // A new page starts at the top of the list, not wherever the last one was scrolled to.
  const goToPage = (next: number) => {
    setPage(next);
    listTop.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const clearFilters = () => {
    setQuery("");
    setGroup("all");
    setIntent("all");
    setPage(1);
  };

  const exportCsv = () =>
    downloadCsv(
      "my-listings.csv",
      toCsv(filteredRows, [
        { header: t("ml.csv.reference"), value: (row) => row.reference },
        { header: t("ml.csv.intent"), value: (row) => row.intent },
        { header: t("common.product"), value: (row) => row.product },
        { header: t("common.quantity"), value: (row) => row.quantity },
        { header: t("common.status"), value: (row) => row.status },
        { header: t("common.views"), value: (row) => row.views },
        { header: t("ml.csv.inquiries"), value: (row) => row.inquiries },
        { header: t("ml.posted"), value: (row) => row.postedAt },
      ]),
    );

  /** What the owner can do next: submit a draft, resubmit after a rejection, or wait. */
  const publishAction = (row: UserIoiRow) => {
    if (row.status === "Pending Review")
      return <span className="text-xs font-medium text-sky-700">{t("ml.awaitingApproval")}</span>;
    if (row.status !== "Draft" && row.status !== "Rejected")
      return <span className="text-xs text-t-muted">—</span>;
    if (!canPublish)
      return (
        <Link to="/dashboard/profile" className={cn(wsButton.link, "text-xs")}>
          {t("ml.verifyToSubmit")}
        </Link>
      );
    return (
      <button
        type="button"
        onClick={() => publishMutation.mutate(row.id)}
        disabled={publishMutation.isPending}
        className={cn(wsButton.primary, "h-7 px-2.5 text-xs")}
      >
        <Upload className="h-3.5 w-3.5" aria-hidden />{" "}
        {row.status === "Rejected" ? t("ml.resubmit") : t("ml.submitForReview")}
      </button>
    );
  };

  const selected = listings.find((listing) => listing.id === search.listing);
  const selectedRow = rows.find((row) => row.id === search.listing);

  return (
    <>
      <PageHeader
        title={t("dash.nav.myListings")}
        subtitle={undefined}
        extra={
          <>
            <button
              type="button"
              onClick={exportCsv}
              disabled={filteredRows.length === 0}
              className={wsButton.default}
            >
              <Download className="h-4 w-4" aria-hidden /> {t("common.export")}
            </button>
            <Link
              to="/dashboard/post-listing"
              search={search.intent ? { intent: search.intent } : {}}
              className={wsButton.primary}
            >
              <Plus className="h-4 w-4" aria-hidden /> {t("ml.newListing")}
            </Link>
          </>
        }
      />

      {user && !canPublish && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-300/60 bg-sky-50 px-4 py-3 text-sky-900 dark:border-sky-400/30 dark:bg-sky-400/10 dark:text-sky-100">
          <p className="max-w-2xl text-sm leading-6">{t("ml.draftsNotice")}</p>
          <Link to="/dashboard/profile" className={wsButton.primary}>
            {t("ml.continueVerification")}
          </Link>
        </div>
      )}

      <div ref={listTop} className="scroll-mt-20" />
      <WsCard flush>
        {rows.length > 0 && (
          <div className="flex flex-col gap-3 border-b border-t-border p-4 xl:flex-row xl:items-center">
            <div className="overflow-x-auto">
              <Segmented
                label={t("ml.filterByStatus")}
                value={group}
                onChange={(value) => {
                  setGroup(value);
                  setPage(1);
                }}
                options={[
                  { value: "all", label: t("ml.group.all", { count: formatNumber(count("all")) }) },
                  {
                    value: "live",
                    label: t("ml.group.live", { count: formatNumber(count("live")) }),
                  },
                  {
                    value: "review",
                    label: t("ml.group.review", { count: formatNumber(count("review")) }),
                  },
                  {
                    value: "ended",
                    label: t("ml.group.ended", { count: formatNumber(count("ended")) }),
                  },
                ]}
              />
            </div>
            <div className="flex flex-1 flex-col gap-2 sm:flex-row xl:justify-end">
              <label className="relative sm:w-64">
                <span className="sr-only">{t("ml.searchListings")}</span>
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-t-muted"
                  aria-hidden
                />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                  placeholder={t("ml.searchPlaceholder")}
                  className={`${wsInput} w-full pl-8`}
                />
              </label>
              <label>
                <span className="sr-only">{t("ml.filterByIntent")}</span>
                <select
                  value={intent}
                  onChange={(event) => {
                    setIntent(event.target.value as "all" | PostIntent);
                    setPage(1);
                  }}
                  className={`${wsInput} w-full sm:w-36`}
                >
                  <option value="all">{t("ml.buyAndSell")}</option>
                  <option value="buy">{t("ml.buying")}</option>
                  <option value="sell">{t("ml.selling")}</option>
                </select>
              </label>
              {hasFilters && (
                <button type="button" onClick={clearFilters} className={wsButton.default}>
                  <X className="h-4 w-4" aria-hidden /> {t("common.reset")}
                </button>
              )}
              <Segmented
                label={t("browse.layout")}
                value={view}
                onChange={setView}
                options={[
                  {
                    value: "table",
                    label: <span className="sr-only">{t("ml.table")}</span>,
                    icon: List,
                  },
                  {
                    value: "cards",
                    label: <span className="sr-only">{t("ml.cards")}</span>,
                    icon: LayoutGrid,
                  },
                ]}
              />
            </div>
          </div>
        )}

        {isPending ? (
          <div className="p-5">
            <TableRowsSkeleton rows={4} label={t("ml.loading")} />
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-red-600" role="alert">
              {tx(error.message)}
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className={cn(wsButton.default, "mt-3")}
            >
              <RefreshCw className="h-4 w-4" aria-hidden /> {t("common.retry")}
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyHint
              icon={PackagePlus}
              title={t("ml.emptyTitle")}
              description={t("ml.emptyText")}
              action={
                <Link
                  to="/dashboard/post-listing"
                  search={search.intent ? { intent: search.intent } : {}}
                  className={emptyHintActionClass}
                >
                  {t("nav.post")}
                </Link>
              }
            />
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="font-medium text-t-ink">{t("ml.noMatch")}</p>
            <p className="mt-1 text-sm text-t-muted">{t("ml.noMatchHint")}</p>
            <button type="button" onClick={clearFilters} className={cn(wsButton.default, "mt-3")}>
              {t("browse.clearFilters")}
            </button>
          </div>
        ) : view === "cards" ? (
          <ListingCards rows={pageRows} onOpen={openListing} action={publishAction} />
        ) : (
          <ListingsTable rows={pageRows} onOpen={openListing} action={publishAction} />
        )}

        {rows.length > 0 && !isPending && !error && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-t-border px-5 py-3 text-xs text-t-muted">
            <span>
              {tp(hasFilters ? "ml.showingFiltered" : "ml.showing", filteredRows.length, {
                first: formatNumber(
                  filteredRows.length === 0 ? 0 : (currentPage - 1) * pageSize + 1,
                ),
                last: formatNumber(Math.min(currentPage * pageSize, filteredRows.length)),
              })}
            </span>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5">
                <span>{t("ml.perPage")}</span>
                <select
                  value={pageSize}
                  onChange={(event) => {
                    setPerPage(Number(event.target.value));
                    setPage(1);
                  }}
                  className="h-8 rounded-md border border-t-border bg-t-surface px-1.5 text-xs text-t-ink focus-visible:outline-2 focus-visible:outline-t-primary"
                >
                  {PAGE_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {formatNumber(size)}
                    </option>
                  ))}
                </select>
              </label>
              {pageCount > 1 && <Pager page={currentPage} pages={pageCount} onPage={goToPage} />}
              <button
                type="button"
                onClick={() => void refetch()}
                disabled={isFetching}
                className="inline-flex items-center gap-1.5 hover:text-t-primary disabled:opacity-60"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", isFetching && "animate-spin")}
                  aria-hidden
                />
                {isFetching ? t("ml.refreshing") : t("common.refresh")}
              </button>
            </div>
          </div>
        )}
      </WsCard>
      {publishMutation.error && (
        <p className="mt-3 text-sm text-red-600" role="alert">
          {tx(publishMutation.error.message)}
        </p>
      )}

      <ListingDrawer
        listing={selected}
        row={selectedRow}
        open={Boolean(search.listing) && !isPending}
        onOpenChange={(open) => !open && setSearch({ listing: null })}
        publish={selectedRow ? publishAction(selectedRow) : null}
      />
    </>
  );
}

/** "120 Quintal" with the unit in the reader's language. */
function localQuantity(quantity: string | null | undefined) {
  if (!quantity) return quantity;
  const match = /^([\d.,]+)\s+(.+)$/.exec(quantity.trim());
  return match ? `${match[1]} ${unitLabel(match[2]!)}` : quantity;
}

/** Listings as a card grid, the alternative to the table. */
function ListingCards({
  rows,
  onOpen,
  action,
}: {
  rows: UserIoiRow[];
  onOpen: (row: UserIoiRow) => void;
  action: (row: UserIoiRow) => ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <ul className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {rows.map((row) => (
        <li
          key={row.id}
          className="flex flex-col rounded-lg border border-t-border bg-t-surface transition hover:shadow-md"
        >
          <button
            type="button"
            onClick={() => onOpen(row)}
            className="flex flex-1 flex-col gap-3 p-4 text-left"
          >
            <span className="flex items-center justify-between gap-2">
              <IntentTag intent={row.intent} />
              <StatusTag status={row.status} />
            </span>
            <span>
              <span className="block text-base font-semibold text-t-ink">{row.product}</span>
              <span className="block text-xs text-t-muted">{row.reference}</span>
            </span>
            <span className="mt-auto grid grid-cols-3 gap-2 text-sm">
              <span>
                <span className="block text-xs text-t-muted">{t("common.quantity")}</span>
                <span className="tabular-nums text-t-ink">{localQuantity(row.quantity)}</span>
              </span>
              <span>
                <span className="block text-xs text-t-muted">{t("common.views")}</span>
                <span className="tabular-nums text-t-ink">{formatNumber(row.views)}</span>
              </span>
              <span>
                <span className="block text-xs text-t-muted">{t("ml.csv.inquiries")}</span>
                <span className="tabular-nums text-t-ink">{formatNumber(row.inquiries)}</span>
              </span>
            </span>
            <QuotationCountLine row={row} />
          </button>
          <div className="flex items-center justify-between gap-2 border-t border-t-border px-4 py-2.5">
            <span className="text-xs text-t-muted">{formatDashDate(row.postedAt)}</span>
            {action(row)}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A listing's details and its inquiries, in a drawer from the right. */
function ListingDrawer({
  listing,
  row,
  open,
  onOpenChange,
  publish,
}: {
  listing: ListingRecord | undefined;
  row: UserIoiRow | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  publish: ReactNode;
}) {
  const { t, tx } = useLanguage();
  const { user } = useSession();
  const { inquiries } = useMyInquiries();
  const related = listing ? inquiries.filter((inquiry) => inquiry.listing_id === listing.id) : [];
  const live = listing?.status === "Active" || listing?.status === "Closing Soon";
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState<"close" | "delete" | null>(null);
  const [notice, setNotice] = useState<MessageKey | "">("");
  const ended = listing?.status === "Closed" || listing?.status === "Expired";
  // Listings that reached others keep their history: close them instead.
  const deletable =
    (listing?.status === "Draft" || listing?.status === "Rejected") && related.length === 0;
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.me.listings });
    await queryClient.invalidateQueries({ queryKey: queryKeys.me.dashboardAll });
    await queryClient.invalidateQueries({ queryKey: queryKeys.listings.all });
  };
  const close = useMutation({
    mutationFn: (id: string) => closeMyListing(id),
    onSuccess: async () => {
      await refresh();
      setNotice("ml.closedNotice");
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteMyListing(id),
    onSuccess: async () => {
      onOpenChange(false);
      await refresh();
    },
  });
  const actionError = close.error ?? remove.error;

  useEffect(() => {
    if (!open) {
      setNotice("");
      close.reset();
      remove.reset();
    }
    // Reset only when the drawer closes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const price =
    listing?.price_amount != null
      ? `${formatNumber(listing.price_amount)} ${listing.price_currency}`
      : null;
  const details: [MessageKey, string | null | undefined][] = listing
    ? [
        ["common.product", row?.product ?? listing.product],
        ["common.category", categoryLabel(listing.category as CategoryId)],
        ["common.quantity", localQuantity(listing.quantity)],
        ["common.price", price],
        ["common.views", row ? formatNumber(row.views) : null],
        ["ml.availableFrom", listing.available_from],
        ["post.expiresAt", listing.expires_at],
        ["common.region", listing.region],
        ["ml.grade", listing.grade],
        ["ml.process", listing.process],
        ["ml.transaction", listing.transaction_type],
        ["ml.source", listing.source],
        ["ml.posted", formatDashDate(listing.created_at)],
      ]
    : [];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="theme-digital trader-console flex w-full flex-col gap-0 border-t-border bg-t-surface p-0 text-t-ink sm:max-w-md"
      >
        {!listing ? (
          <>
            <SheetHeader className="border-b border-t-border p-5">
              <SheetTitle className="text-t-ink">{t("ml.notFound")}</SheetTitle>
              <SheetDescription>{t("ml.notFoundText")}</SheetDescription>
            </SheetHeader>
          </>
        ) : (
          <>
            <SheetHeader className="space-y-2 border-b border-t-border p-5 pr-12 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <IntentTag intent={listing.intent} />
                <StatusTag status={listing.status} />
              </div>
              <SheetTitle className="text-lg text-t-ink">
                {row?.product ?? listing.product}
              </SheetTitle>
              <SheetDescription>{listing.reference}</SheetDescription>
            </SheetHeader>
            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              {listing.status === "Rejected" && (
                <div
                  role="note"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
                >
                  <p className="font-semibold">{t("ml.notApproved")}</p>
                  <p className="mt-1">{listing.review_note ?? t("ml.notApprovedDefault")}</p>
                  <p className="mt-2 text-xs text-red-800">{t("ml.notApprovedHint")}</p>
                </div>
              )}
              {listing.status === "Pending Review" && (
                <p
                  role="note"
                  className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900"
                >
                  {t("ml.reviewingNote")}
                </p>
              )}
              {listing.status === "Draft" && (
                <p
                  role="note"
                  className="rounded-lg border border-t-border bg-t-bg px-4 py-3 text-sm text-t-ink"
                >
                  {t("ml.draftNote")}
                </p>
              )}
              <dl className="divide-y divide-t-border rounded-lg border border-t-border text-sm">
                {details
                  .filter(([, value]) => value)
                  .map(([label, value]) => (
                    <div key={label} className="grid grid-cols-[8rem_1fr] gap-3 px-4 py-2.5">
                      <dt className="text-t-muted">{t(label)}</dt>
                      <dd className="break-words text-t-ink">{value}</dd>
                    </div>
                  ))}
              </dl>
              {listing.description && (
                <section>
                  <h3 className="mb-2 text-sm font-semibold">{t("common.description")}</h3>
                  <p className="whitespace-pre-line text-sm leading-6 text-t-ink/85">
                    {listing.description}
                  </p>
                </section>
              )}
              {listing.intent === "buy" && <RequestQuotationsCallout listing={listing} />}
              <section>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                  <MessageSquare className="h-4 w-4 text-t-primary" aria-hidden />
                  {t("ml.inquiriesCount", { count: formatNumber(related.length) })}
                </h3>
                {related.length === 0 ? (
                  <p className="text-sm text-t-muted">{t("ml.noInquiries")}</p>
                ) : (
                  <ul className="divide-y divide-t-border rounded-lg border border-t-border">
                    {related.map((inquiry) => (
                      <li key={inquiry.id}>
                        <Link
                          to="/dashboard/inquiries/$inquiryId"
                          params={{ inquiryId: inquiry.id }}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-t-bg"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-t-ink">
                              {counterpartName(inquiry, user?.id)}
                            </span>
                            <span className="block truncate text-xs text-t-muted">
                              {formatDashDate(inquiry.created_at)}
                            </span>
                          </span>
                          <StatusTag status={inquiry.status} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
            <div className="space-y-3 border-t border-t-border p-4">
              {(notice || actionError) && (
                <p
                  role={actionError ? "alert" : "status"}
                  className={cn(
                    "text-sm font-medium",
                    actionError ? "text-red-700" : "text-t-success",
                  )}
                >
                  {actionError ? tx(actionError.message) : notice && t(notice)}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-end gap-2">
                {deletable && (
                  <button
                    type="button"
                    onClick={() => setConfirming("delete")}
                    className={cn(wsButton.default, "text-red-700")}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden /> {t("common.delete")}
                  </button>
                )}
                {!ended && !deletable && (
                  <button
                    type="button"
                    onClick={() => setConfirming("close")}
                    className={wsButton.default}
                  >
                    <Archive className="h-4 w-4" aria-hidden /> {t("ml.closeListing")}
                  </button>
                )}
                {!ended && (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className={wsButton.default}
                  >
                    <Pencil className="h-4 w-4" aria-hidden /> {t("common.edit")}
                  </button>
                )}
                {live && (
                  <Link
                    to="/explore/offers/$postId"
                    params={{ postId: listing.id }}
                    className={wsButton.default}
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden /> {t("ml.viewOnMarket")}
                  </Link>
                )}
                {(listing.status === "Draft" ||
                  listing.status === "Rejected" ||
                  listing.status === "Pending Review") &&
                  publish}
              </div>
            </div>
            <EditListingDialog
              listing={listing}
              open={editing}
              onOpenChange={setEditing}
              onSaved={(saved) =>
                setNotice(
                  saved.status === "Draft"
                    ? "ml.draftSaved"
                    : saved.status === "Active"
                      ? "ml.savedLive"
                      : "ml.savedReview",
                )
              }
            />
            <AlertDialog
              open={confirming !== null}
              onOpenChange={(next) => !next && setConfirming(null)}
            >
              <AlertDialogContent className="theme-digital trader-console">
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {confirming === "delete" ? t("ml.deleteTitle") : t("ml.closeTitle")}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {confirming === "delete" ? t("ml.deleteText") : t("ml.closeText")}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() =>
                      confirming === "delete" ? remove.mutate(listing.id) : close.mutate(listing.id)
                    }
                  >
                    {confirming === "delete" ? t("ml.deleteListing") : t("ml.closeListing")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

/**
 * Page buttons: previous, the page numbers (the first, the last and those around
 * the current one, with "…" between), and next. Phones show just the arrows and
 * "Page X of Y".
 */
function Pager({
  page,
  pages,
  onPage,
}: {
  page: number;
  pages: number;
  onPage: (page: number) => void;
}) {
  const { t } = useLanguage();
  const box =
    "grid h-8 min-w-8 place-items-center rounded-md border px-2 transition-colors disabled:cursor-not-allowed disabled:opacity-50";
  return (
    <nav aria-label={t("ml.pagination")} className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => onPage(page - 1)}
        disabled={page === 1}
        aria-label={t("ml.previousPage")}
        className={cn(box, "border-t-border hover:text-t-primary")}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden />
      </button>
      <ul className="hidden items-center gap-1.5 sm:flex">
        {pageNumbers(page, pages).map((number, index) =>
          number === null ? (
            <li key={`gap-${index}`} aria-hidden className="px-1">
              …
            </li>
          ) : (
            <li key={number}>
              <button
                type="button"
                onClick={() => onPage(number)}
                aria-label={t("ml.goToPage", { page: formatNumber(number) })}
                aria-current={number === page ? "page" : undefined}
                className={cn(
                  box,
                  "tabular-nums",
                  number === page
                    ? "border-t-primary bg-t-primary font-semibold text-white"
                    : "border-t-border text-t-ink hover:border-t-primary hover:text-t-primary",
                )}
              >
                {formatNumber(number)}
              </button>
            </li>
          ),
        )}
      </ul>
      <span aria-live="polite" className="px-1 sm:hidden">
        {t("common.page", { page: formatNumber(page), pages: formatNumber(pages) })}
      </span>
      <button
        type="button"
        onClick={() => onPage(page + 1)}
        disabled={page === pages}
        aria-label={t("ml.nextPage")}
        className={cn(box, "border-t-border hover:text-t-primary")}
      >
        <ChevronRight className="h-4 w-4" aria-hidden />
      </button>
    </nav>
  );
}

/** 1 … 4 5 [6] 7 8 … 20: the first, the last and two either side of the current page. */
function pageNumbers(page: number, pages: number): (number | null)[] {
  const wanted = new Set([1, pages]);
  for (let number = page - 2; number <= page + 2; number++) {
    if (number >= 1 && number <= pages) wanted.add(number);
  }
  const sorted = [...wanted].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((number, index) => {
    const before = sorted[index - 1];
    if (before !== undefined && number - before > 1)
      out.push(number - before === 2 ? before + 1 : null);
    out.push(number);
  });
  return out;
}
