import { createColumnHelper } from "@tanstack/react-table";
import { Check, CircleSlash, ClipboardCheck, Eye, Flag, RotateCcw, Trash2, X } from "lucide-react";
import { useState } from "react";

import type { AdminListing } from "@/features/admin/api/admin.api";
import { formatDay, formatMoney, formatNumber } from "@/features/admin/components/charts/charts";
import { Notice } from "@/features/admin/components/demo-ui";
import { ReviewActions } from "@/features/admin/components/listings/review-actions";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { FormDialog, NewButton } from "@/features/admin/components/page/form-dialog";
import {
  AdminDataTable,
  toolbarSelectClass,
} from "@/features/admin/components/tables/admin-data-table";
import {
  AvatarCell,
  Chip,
  HoverButton,
  IconAction,
  RowActions,
  RowMenu,
  StatusDot,
} from "@/features/admin/components/tables/table-cells";
import { bulkButtonClass, downloadCsv } from "@/features/admin/components/tables/table-utils";
import {
  useAdminListingActions,
  useAllAdminListings,
} from "@/features/admin/hooks/use-admin-listings";
import { usePublicCatalog } from "@/features/admin/hooks/use-catalog";
import { OfferForm } from "@/features/admin/pages/offers/offer-form";
import { FormAlert } from "@/features/auth/components/form-alert";
import { useSession } from "@/features/auth/hooks/use-session";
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

const STATUSES = ["Pending Review", "Active", "Flagged", "Closed", "Rejected", "Draft"] as const;
type StatusTab = "all" | (typeof STATUSES)[number];
const column = createColumnHelper<AdminListing>();

const COPY = {
  sell: {
    title: "Sell offers",
    description: "Sell offers traders have posted. Approve, close or remove them.",
    plural: "sell offers",
    add: "Add sell offer",
    trader: "Seller",
    kind: "sell offer",
    dialogDescription: "Post a sell offer for a trader, e.g. one sent by phone or at a market.",
  },
  buy: {
    title: "Buy requests",
    description: "Buyers' requests. Approve, close or remove them.",
    plural: "buy requests",
    add: "Add buy request",
    trader: "Buyer",
    kind: "buy request",
    dialogDescription: "Post a buy request for a trader.",
  },
} as const;

const inReview = (listing: AdminListing) =>
  listing.status === "Pending Review" || listing.status === "Flagged";
const isLive = (listing: AdminListing) =>
  listing.status === "Active" || listing.status === "Closing Soon";
const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "The request could not be completed.";

/**
 * Real sell offers or buy inquiries from the API, with search, filters, status
 * tabs, review actions and posting on a trader's behalf.
 */
export function OffersListPage({ intent }: { intent: "sell" | "buy" }) {
  const copy = COPY[intent];
  const { user } = useSession();
  const listings = useAllAdminListings(intent);
  const actions = useAdminListingActions();
  const { categories } = usePublicCatalog();
  const [category, setCategory] = useState("all");
  const [tab, setTab] = useState<StatusTab>("all");
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<AdminListing | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const all = listings.data ?? [];
  const viewing = all.find((listing) => listing.id === viewingId) ?? null;
  const categoryName = (id: string) => categories.find((item) => item.id === id)?.name ?? id;
  const productName = (listing: AdminListing) => listing.product_name ?? listing.product;
  const inCategory = all.filter((listing) => category === "all" || listing.category === category);
  const rows = inCategory.filter((listing) => tab === "all" || listing.status === tab);
  const busy =
    actions.approve.isPending ||
    actions.reject.isPending ||
    actions.setStatus.isPending ||
    actions.remove.isPending;

  const report = (message: string) => {
    setActionError("");
    setNotice(message);
  };
  const fail = (error: unknown) => {
    setNotice("");
    setActionError(errorText(error));
  };

  const approve = (listing: AdminListing) =>
    actions.approve.mutate(listing.id, {
      onSuccess: () => report(`${listing.reference} is now live on the market.`),
      onError: fail,
    });
  const changeStatus = (listing: AdminListing, status: "Active" | "Closed" | "Flagged") =>
    actions.setStatus.mutate(
      { id: listing.id, status },
      {
        onSuccess: () =>
          report(
            status === "Flagged"
              ? `${listing.reference} was flagged for review.`
              : `${listing.reference} is now ${status}.`,
          ),
        onError: fail,
      },
    );

  /** Runs one action per listing; reports how many worked and the first failure. */
  const bulk = async (
    list: AdminListing[],
    run: (listing: AdminListing) => Promise<unknown>,
    verb: string,
  ) => {
    const results = await Promise.allSettled(list.map(run));
    const failed = results.filter((result) => result.status === "rejected");
    const done = list.length - failed.length;
    setNotice(done ? `${done} ${copy.plural} ${verb}.` : "");
    setActionError(
      failed.length
        ? `${failed.length} could not be changed: ${errorText((failed[0] as PromiseRejectedResult).reason)}`
        : "",
    );
  };

  const exportCsv = (list: AdminListing[]) =>
    downloadCsv(
      copy.plural,
      [
        "Reference",
        "Product",
        "Commodity",
        copy.trader,
        "Region",
        "Quantity",
        "Price",
        "Currency",
        "Status",
        "Views",
        "Posted",
      ],
      list.map((listing) => [
        listing.reference,
        productName(listing),
        categoryName(listing.category),
        listing.owner_name ?? "",
        listing.region ?? "",
        listing.quantity ?? "",
        listing.price_amount ?? "",
        listing.price_currency,
        listing.status,
        listing.views,
        listing.created_at.slice(0, 10),
      ]),
    );

  const columns = [
    column.accessor(productName, {
      id: "product",
      header: "Product",
      enableHiding: false,
      cell: ({ row: { original: listing } }) => (
        <AvatarCell name={productName(listing)} sub={listing.reference} mono />
      ),
    }),
    column.accessor((listing) => categoryName(listing.category), {
      id: "commodity",
      header: "Commodity",
      cell: (info) => <Chip>{info.getValue<string>()}</Chip>,
    }),
    column.accessor((listing) => listing.owner_name ?? "", {
      id: "trader",
      header: copy.trader,
      cell: ({ row: { original: listing } }) => (
        <div className="max-w-52">
          <p className="truncate">{listing.owner_name ?? "Unknown trader"}</p>
          <p className="truncate text-xs text-t-muted">{listing.region ?? "Region not given"}</p>
        </div>
      ),
    }),
    column.accessor("price_amount", {
      id: "price",
      header: "Price",
      sortUndefined: "last",
      meta: { className: "whitespace-nowrap" },
      cell: ({ row: { original: listing } }) => (
        <>
          <p className="font-medium tabular-nums">
            {listing.price_amount === null ? (
              <span className="font-normal text-t-muted">On request</span>
            ) : (
              formatMoney(listing.price_amount, listing.price_currency)
            )}
          </p>
          {listing.quantity && (
            <p className="text-xs tabular-nums text-t-muted">{listing.quantity}</p>
          )}
        </>
      ),
    }),
    column.accessor("status", {
      header: "Status",
      cell: (info) => <StatusDot status={info.getValue<string>()} />,
    }),
    column.accessor("views", {
      header: "Views",
      meta: { align: "right" },
      cell: (info) => formatNumber(info.getValue<number>() ?? 0),
    }),
    column.accessor("created_at", {
      header: "Posted",
      meta: { className: "whitespace-nowrap" },
      cell: (info) => <span>{formatDay(info.getValue<string>())}</span>,
    }),
    column.display({
      id: "actions",
      header: "",
      enableHiding: false,
      meta: { label: "Actions", className: "whitespace-nowrap" },
      cell: ({ row: { original: listing } }) => {
        const own = listing.owner_id === user?.id;
        return (
          <RowActions>
            <HoverButton
              label={`${inReview(listing) ? "Review" : "View"} ${listing.reference}`}
              text={inReview(listing) ? "Review" : "View"}
              icon={inReview(listing) ? ClipboardCheck : Eye}
              onClick={() => setViewingId(listing.id)}
            />
            {inReview(listing) && !own && (
              <IconAction
                label={`Approve ${listing.reference}`}
                title={listing.owner_verified ? "Approve" : "Owner must be verified first"}
                icon={Check}
                tone="success"
                disabled={busy || !listing.owner_verified}
                onClick={() => approve(listing)}
              />
            )}
            <RowMenu
              label={`More actions for ${listing.reference}`}
              items={[
                { label: "View details", icon: Eye, onSelect: () => setViewingId(listing.id) },
                "separator",
                inReview(listing) &&
                  !own && {
                    label: "Approve",
                    icon: Check,
                    disabled: busy || !listing.owner_verified,
                    onSelect: () => approve(listing),
                  },
                inReview(listing) &&
                  !own && { label: "Reject…", icon: X, onSelect: () => setViewingId(listing.id) },
                isLive(listing) && {
                  label: "Close",
                  icon: CircleSlash,
                  disabled: busy,
                  onSelect: () => changeStatus(listing, "Closed"),
                },
                isLive(listing) && {
                  label: "Flag for review",
                  icon: Flag,
                  disabled: busy,
                  onSelect: () => changeStatus(listing, "Flagged"),
                },
                listing.status === "Closed" && {
                  label: "Reopen",
                  icon: RotateCcw,
                  disabled: busy,
                  onSelect: () => changeStatus(listing, "Active"),
                },
                "separator",
                {
                  label: "Delete",
                  icon: Trash2,
                  danger: true,
                  disabled: busy,
                  onSelect: () => setRemoving(listing),
                },
              ]}
            />
          </RowActions>
        );
      },
    }),
  ];

  return (
    <>
      <AdminPageHeader
        title={copy.title}
        count={listings.data ? all.length : undefined}
        description={copy.description}
        actions={
          <NewButton
            label={copy.add}
            onClick={() => {
              setNotice("");
              setActionError("");
              setAdding(true);
            }}
          />
        }
      />
      <Notice>{notice}</Notice>
      {(listings.isError || actionError) && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <FormAlert
            message={
              listings.isError
                ? `${copy.title} could not be loaded: ${errorText(listings.error)}`
                : actionError
            }
          />
          {listings.isError && (
            <button
              type="button"
              onClick={() => void listings.refetch()}
              className="h-9 rounded-lg border border-t-border px-3 text-sm font-medium hover:bg-t-bg"
            >
              Try again
            </button>
          )}
        </div>
      )}

      <FormDialog
        open={adding}
        onOpenChange={setAdding}
        title={copy.add}
        description={copy.dialogDescription}
      >
        {adding && (
          <OfferForm
            intent={intent}
            onCancel={() => setAdding(false)}
            onPosted={(listing) => {
              setAdding(false);
              report(
                listing.status === "Draft"
                  ? `${listing.reference} saved as a draft for ${listing.owner_name ?? "the trader"}: the trader must be verified before it can be reviewed.`
                  : `${listing.reference} posted for ${listing.owner_name ?? "the trader"} (${listing.status}).`,
              );
            }}
          />
        )}
      </FormDialog>

      <AdminDataTable
        ariaLabel={copy.title}
        columns={columns}
        data={rows}
        loading={listings.isPending}
        getRowId={(listing) => listing.id}
        initialSorting={[{ id: "created_at", desc: true }]}
        minWidth="1000px"
        search={{
          placeholder: `Search ${copy.plural}…`,
          text: (listing) =>
            `${listing.reference} ${listing.owner_name ?? ""} ${listing.region ?? ""} ${productName(listing)}`,
        }}
        filters={
          <>
            <select
              aria-label="Commodity"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={toolbarSelectClass}
            >
              <option value="all">All commodities</option>
              {categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Status"
              value={tab}
              onChange={(e) => setTab(e.target.value as StatusTab)}
              className={toolbarSelectClass}
            >
              <option value="all">All statuses</option>
              {STATUSES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </>
        }
        tabs={undefined}
        selectable
        bulkActions={(selected, clear) => (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                void bulk(
                  selected.filter((item) => inReview(item) && item.owner_id !== user?.id),
                  (item) => actions.approve.mutateAsync(item.id),
                  "approved",
                );
                clear();
              }}
              className={bulkButtonClass}
            >
              Approve
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                void bulk(
                  selected.filter(isLive),
                  (item) => actions.setStatus.mutateAsync({ id: item.id, status: "Closed" }),
                  "closed",
                );
                clear();
              }}
              className={bulkButtonClass}
            >
              Close
            </button>
          </>
        )}
        onRefresh={() => void listings.refetch()}
        onExport={exportCsv}
        columnMenu
        itemNoun={copy.plural}
        pageSize={10}
        rowClassName={(listing) =>
          (listing.status === "Closed" || listing.status === "Rejected") && "[&_td]:opacity-60"
        }
        emptyMessage={all.length ? `No ${copy.plural} here.` : `No ${copy.plural} yet.`}
      />

      <FormDialog
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewingId(null)}
        title={viewing ? `${productName(viewing)} · ${viewing.reference}` : ""}
        description={viewing ? `${categoryName(viewing.category)} ${copy.kind}` : ""}
      >
        {viewing && (
          <div className="space-y-5">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              {(
                [
                  ["Status", <StatusDot key="status" status={viewing.status} />],
                  [copy.trader, viewing.owner_name ?? "Unknown trader"],
                  ["Verified trader", viewing.owner_verified ? "Yes" : "No"],
                  ["Region", viewing.region ?? "—"],
                  ["Quantity", viewing.quantity ?? "—"],
                  [
                    intent === "sell" ? "Asking price" : "Target price",
                    viewing.price_amount === null
                      ? "On request"
                      : formatMoney(viewing.price_amount, viewing.price_currency),
                  ],
                  ["Views", formatNumber(viewing.views ?? 0)],
                  ["Posted", formatDay(viewing.created_at)],
                  ["Source", viewing.source],
                ] as const
              ).map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-t-muted">{label}</dt>
                  <dd className="mt-0.5 font-medium text-t-ink">{value}</dd>
                </div>
              ))}
            </dl>
            {viewing.description && (
              <p className="whitespace-pre-line rounded-lg bg-t-bg p-3 text-sm text-t-ink/85">
                {viewing.description}
              </p>
            )}
            {viewing.review_note && (
              <p className="text-sm text-red-700">Review note: {viewing.review_note}</p>
            )}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-t-border pt-4">
              <button
                type="button"
                onClick={() => {
                  setRemoving(viewing);
                  setViewingId(null);
                }}
                className="mr-auto inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" aria-hidden /> Delete
              </button>
              {inReview(viewing) ? (
                viewing.owner_id === user?.id ? (
                  <p className="text-sm text-t-muted">
                    Your own listing: another staff member reviews it.
                  </p>
                ) : (
                  <ReviewActions
                    id={viewing.id}
                    name={`${productName(viewing)} (${viewing.reference})`}
                    disabled={busy}
                    canApprove={viewing.owner_verified}
                    onDecide={(decision) => {
                      const target = viewing;
                      setViewingId(null);
                      if (decision.decision === "approve") approve(target);
                      else
                        actions.reject.mutate(
                          { id: target.id, reason: decision.reason ?? "" },
                          {
                            onSuccess: () =>
                              report(`${target.reference} was rejected; the trader can see why.`),
                            onError: fail,
                          },
                        );
                    }}
                  />
                )
              ) : isLive(viewing) ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => changeStatus(viewing, "Closed")}
                  className="h-10 rounded-lg border border-t-border px-4 text-sm font-semibold hover:bg-t-bg"
                >
                  Close {intent === "sell" ? "offer" : "inquiry"}
                </button>
              ) : viewing.status === "Closed" ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => changeStatus(viewing, "Active")}
                  className="h-10 rounded-lg bg-t-primary px-5 text-sm font-semibold text-[var(--t-on-primary)] hover:bg-t-primary/90"
                >
                  Reopen
                </button>
              ) : null}
            </div>
          </div>
        )}
      </FormDialog>

      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent className="theme-digital admin-console">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {removing?.reference}?</AlertDialogTitle>
            <AlertDialogDescription>
              It is removed for good. Listings buyers have inquired about cannot be deleted; close
              them instead to keep the history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!removing) return;
                const target = removing;
                actions.remove.mutate(target.id, {
                  onSuccess: () => report(`${target.reference} deleted.`),
                  onError: fail,
                });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
