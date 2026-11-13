import { Link } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { Check, ClipboardCheck, Download, Eye, Flag, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  approveAdminListing,
  fetchAdminListings,
  rejectAdminListing,
  updateAdminListingStatus,
} from "@/features/admin/api/admin.api";
import { ReviewActions } from "@/features/admin/components/listings/review-actions";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { FormDialog } from "@/features/admin/components/page/form-dialog";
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
import { downloadCsv, outlineButtonClass } from "@/features/admin/components/tables/table-utils";
import type { ReviewDecision } from "@/features/admin/hooks/use-listing-review";
import { formatDashDate, type AdminListingRow } from "@/features/dashboard/data/dashboard";

const STATUSES = [
  "Pending Review",
  "Active",
  "Flagged",
  "Closing Soon",
  "Rejected",
  "Draft",
] as const;
const column = createColumnHelper<AdminListingRow>();

/** Every listing from the API in a table, with review and flag actions. */
export function AdminListingsPage() {
  const [remoteItems, setRemoteItems] = useState<AdminListingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<
    "All" | "Active" | "Flagged" | "Closing Soon" | "Pending Review" | "Rejected" | "Draft"
  >("All");
  const items = remoteItems;

  useEffect(() => {
    let active = true;
    void fetchAdminListings()
      .then((listings) => {
        if (!active) return;
        setRemoteItems(
          listings.map((listing) => ({
            id: listing.id,
            reference: listing.reference,
            trader: listing.owner_name ?? listing.owner_id,
            intent: listing.intent,
            product: `${listing.product_name ?? listing.product}${listing.grade ? ` — ${listing.grade}` : ""}`,
            status: listing.status as AdminListingRow["status"],
            postedAt: listing.created_at,
          })),
        );
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (active)
          setLoadError(
            error instanceof Error ? error.message : "Unable to load database listings.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  /** Approval and rejection go through review, which checks the owner. */
  const decide = ({ id, decision, reason }: ReviewDecision) => {
    void (decision === "approve" ? approveAdminListing(id) : rejectAdminListing(id, reason ?? ""))
      .then((listing) =>
        setRemoteItems((current) =>
          current.map((item) =>
            item.id === id
              ? { ...item, status: listing.status as AdminListingRow["status"] }
              : item,
          ),
        ),
      )
      .catch((error: unknown) =>
        setLoadError(error instanceof Error ? error.message : "Unable to review listing."),
      );
  };

  const updateStatus = (id: string, nextStatus: "Flagged") => {
    void updateAdminListingStatus(id, nextStatus)
      .then((listing) => {
        setRemoteItems((current) =>
          current.map((item) =>
            item.id === id
              ? { ...item, status: listing.status as AdminListingRow["status"] }
              : item,
          ),
        );
      })
      .catch((error: unknown) =>
        setLoadError(error instanceof Error ? error.message : "Unable to update listing status."),
      );
  };
  const [viewingId, setViewingId] = useState<string | null>(null);
  const viewing = items.find((row) => row.id === viewingId) ?? null;

  const filtered = useMemo(
    () => items.filter((row) => status === "All" || row.status === status),
    [items, status],
  );

  const exportCsv = (list: AdminListingRow[]) =>
    downloadCsv(
      "listings",
      ["Reference", "Product", "Type", "Trader", "Status", "Posted"],
      list.map((row) => [
        row.reference,
        row.product,
        row.intent === "buy" ? "Buy request" : "Sell offer",
        row.trader,
        row.status,
        row.postedAt.slice(0, 10),
      ]),
    );

  const columns = [
    column.accessor("product", {
      header: "Product",
      enableHiding: false,
      cell: ({ row: { original: row } }) => <AvatarCell name={row.product} sub={row.reference} />,
    }),
    column.accessor("intent", {
      header: "Type",
      cell: (info) => (
        <Chip>{info.getValue<"buy" | "sell">() === "buy" ? "Buy request" : "Sell offer"}</Chip>
      ),
    }),
    column.accessor("trader", {
      header: "Trader",
      cell: (info) => <span className="text-t-ink/80">{info.getValue<string>()}</span>,
    }),
    column.accessor("status", {
      header: "Status",
      cell: (info) => <StatusDot status={info.getValue<string>()} />,
    }),
    column.accessor("postedAt", {
      header: "Posted",
      cell: (info) => (
        <span className="text-xs text-t-muted">{formatDashDate(info.getValue<string>())}</span>
      ),
    }),
    column.display({
      id: "actions",
      header: "Actions",
      enableHiding: false,
      meta: { className: "w-32 whitespace-nowrap" },
      cell: ({ row: { original: row } }) => {
        const reviewable = row.status === "Flagged" || row.status === "Pending Review";
        const live = row.status === "Active" || row.status === "Closing Soon";
        return (
          <RowActions>
            <HoverButton
              label={`${reviewable ? "Review" : "View"} ${row.reference}`}
              text={reviewable ? "Review" : "View"}
              icon={reviewable ? ClipboardCheck : Eye}
              onClick={() => setViewingId(row.id)}
            />
            {reviewable && (
              <IconAction
                label={`Approve ${row.reference}`}
                title="Approve"
                icon={Check}
                tone="success"
                onClick={() => decide({ id: row.id, decision: "approve" })}
              />
            )}
            <RowMenu
              label={`More actions for ${row.reference}`}
              items={[
                { label: "View details", icon: Eye, onSelect: () => setViewingId(row.id) },
                reviewable && "separator",
                reviewable && {
                  label: "Approve",
                  icon: Check,
                  onSelect: () => decide({ id: row.id, decision: "approve" }),
                },
                reviewable && {
                  label: "Reject…",
                  icon: X,
                  onSelect: () => setViewingId(row.id),
                },
                live && "separator",
                live && {
                  label: "Flag for review",
                  icon: Flag,
                  danger: true,
                  onSelect: () => updateStatus(row.id, "Flagged"),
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
        title="Listings"
        count={loading ? undefined : items.length}
        description="Every offer and buy request on the market, in any status."
        actions={
          <>
            <Link
              to="/explore/offers"
              className="px-2 text-sm font-semibold text-t-primary hover:underline"
            >
              Open market
            </Link>
          </>
        }
      />
      {loadError && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {loadError}
        </p>
      )}
      <AdminDataTable
        ariaLabel="All listings"
        columns={columns}
        data={filtered}
        loading={loading}
        getRowId={(row) => row.id}
        initialSorting={[{ id: "postedAt", desc: true }]}
        minWidth="860px"
        search={{
          placeholder: "Search listings…",
          text: (row) => `${row.reference} ${row.trader} ${row.product}`,
        }}
        filters={
          <select
            aria-label="Listing status"
            value={status}
            onChange={(event) => setStatus(event.target.value as typeof status)}
            className={toolbarSelectClass}
          >
            <option value="All">All statuses</option>
            {STATUSES.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        }
        tabs={undefined}
        columnMenu
        onExport={exportCsv}
        itemNoun="listings"
        pageSize={10}
        emptyMessage={
          items.length
            ? "No listings with this status."
            : "No listings yet. They appear here as soon as traders post them."
        }
      />
      <FormDialog
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewingId(null)}
        title={viewing ? `${viewing.product} · ${viewing.reference}` : ""}
        description={viewing ? (viewing.intent === "buy" ? "Buy request" : "Sell offer") : ""}
      >
        {viewing && (
          <div className="space-y-5">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <dt className="text-xs text-t-muted">Status</dt>
                <dd className="mt-0.5">
                  <StatusDot status={viewing.status} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-t-muted">Trader</dt>
                <dd className="mt-0.5 font-medium text-t-ink">{viewing.trader}</dd>
              </div>
              <div>
                <dt className="text-xs text-t-muted">Product</dt>
                <dd className="mt-0.5 font-medium text-t-ink">{viewing.product}</dd>
              </div>
              <div>
                <dt className="text-xs text-t-muted">Posted</dt>
                <dd className="mt-0.5 font-medium text-t-ink">
                  {formatDashDate(viewing.postedAt)}
                </dd>
              </div>
            </dl>
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-t-border pt-4">
              {viewing.status === "Flagged" || viewing.status === "Pending Review" ? (
                <ReviewActions
                  id={viewing.id}
                  name={`${viewing.product} (${viewing.reference})`}
                  onDecide={(decision) => {
                    decide(decision);
                    setViewingId(null);
                  }}
                />
              ) : viewing.status === "Active" || viewing.status === "Closing Soon" ? (
                <button
                  type="button"
                  onClick={() => {
                    updateStatus(viewing.id, "Flagged");
                    setViewingId(null);
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-t-border px-4 text-sm font-semibold text-red-700 hover:bg-red-50"
                >
                  <Flag className="h-4 w-4" aria-hidden /> Flag for review
                </button>
              ) : (
                <p className="text-sm text-t-muted">
                  No actions for a {viewing.status.toLowerCase()} listing.
                </p>
              )}
            </div>
          </div>
        )}
      </FormDialog>
    </>
  );
}
