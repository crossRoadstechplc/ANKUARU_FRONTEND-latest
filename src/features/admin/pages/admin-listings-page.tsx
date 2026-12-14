import { Link } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { Check, ClipboardCheck, Eye, Flag, X } from "lucide-react";
import { useState } from "react";

import type { AdminListing } from "@/features/admin/api/admin.api";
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
import { downloadCsv } from "@/features/admin/components/tables/table-utils";
import {
  useAdminListingActions,
  useAdminListingTable,
} from "@/features/admin/hooks/use-admin-listings";
import type { ReviewDecision } from "@/features/admin/hooks/use-listing-review";
import { formatDashDate, type AdminListingRow } from "@/features/dashboard/data/dashboard";
import { useLanguage } from "@/shared/i18n/use-language";

const STATUSES = [
  "Pending Review",
  "Active",
  "Flagged",
  "Closing Soon",
  "Rejected",
  "Draft",
] as const;
const column = createColumnHelper<AdminListingRow>();

/** Staff fields shown in this table. */
const toRow = (listing: AdminListing): AdminListingRow => ({
  id: listing.id,
  reference: listing.reference,
  trader: listing.owner_name ?? listing.owner_id,
  intent: listing.intent,
  product: `${listing.product_name ?? listing.product}${listing.grade ? ` — ${listing.grade}` : ""}`,
  status: listing.status as AdminListingRow["status"],
  postedAt: listing.created_at,
});

const errorText = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

/** Every listing in a table paged by the API, with review and flag actions. */
export function AdminListingsPage() {
  const { t } = useLanguage();
  const [status, setStatus] = useState<"All" | (typeof STATUSES)[number]>("All");
  const listings = useAdminListingTable(
    { status: status === "All" ? undefined : status },
    { pageSize: 10, sortedBy: "postedAt" },
  );
  const actions = useAdminListingActions();
  const [actionError, setActionError] = useState("");
  const items = listings.rows.map(toRow);
  const filtered = status !== "All" || listings.server.query.trim() !== "";
  const loadError = listings.isError
    ? errorText(listings.error, "Unable to load database listings.")
    : actionError;

  /** Approval and rejection go through review, which checks the owner. */
  const decide = ({ id, decision, reason }: ReviewDecision) => {
    setActionError("");
    const onError = (error: unknown) =>
      setActionError(errorText(error, "Unable to review listing."));
    if (decision === "approve") actions.approve.mutate(id, { onError });
    else actions.reject.mutate({ id, reason: reason ?? "" }, { onError });
  };

  const updateStatus = (id: string, nextStatus: "Flagged") => {
    setActionError("");
    actions.setStatus.mutate(
      { id, status: nextStatus },
      {
        onError: (error) => setActionError(errorText(error, "Unable to update listing status.")),
      },
    );
  };
  const [viewingId, setViewingId] = useState<string | null>(null);
  const viewing = items.find((row) => row.id === viewingId) ?? null;

  /** Downloads every listing matching the status and search, not just this page. */
  const exportCsv = async () => {
    const list = await listings.fetchAllMatching().catch((error: unknown) => {
      setActionError(errorText(error, "Unable to export listings."));
      return null;
    });
    if (!list) return;
    downloadCsv(
      "listings",
      ["Reference", "Product", "Type", "Trader", "Status", "Posted"],
      list
        .map(toRow)
        .map((row) => [
          row.reference,
          row.product,
          row.intent === "buy" ? t("dash.buyRequest") : t("dash.sellOffer"),
          row.trader,
          row.status,
          row.postedAt.slice(0, 10),
        ]),
    );
  };

  const columns = [
    column.accessor("product", {
      header: "Product",
      enableHiding: false,
      cell: ({ row: { original: row } }) => <AvatarCell name={row.product} sub={row.reference} />,
    }),
    column.accessor("intent", {
      header: "Type",
      cell: (info) => (
        <Chip>{info.getValue<"buy" | "sell">() === "buy" ? t("dash.buyRequest") : t("dash.sellOffer")}</Chip>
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
              label={`${reviewable ? t("al.step.Review") : t("common.view")} ${row.reference}`}
              text={reviewable ? t("al.step.Review") : t("common.view")}
              icon={reviewable ? ClipboardCheck : Eye}
              onClick={() => setViewingId(row.id)}
            />
            {reviewable && (
              <IconAction
                label={`Approve ${row.reference}`}
                title={t("adm.approve")}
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
        title={t("tab.listings")}
        count={listings.data && !filtered ? listings.data.total : undefined}
        actions={
          <>
            <Link
              to="/explore/offers"
              className="px-2 text-sm font-semibold text-t-primary hover:underline"
            >
              {t("adm.openMarket")}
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
        data={items}
        loading={listings.isPending}
        server={listings.server}
        getRowId={(row) => row.id}
        minWidth="860px"
        search={{
          placeholder: "Search listings…",
          text: (row) => `${row.reference} ${row.trader} ${row.product}`,
        }}
        filters={
          <select
            aria-label={t("adm.listingStatus")}
            value={status}
            onChange={(event) => setStatus(event.target.value as typeof status)}
            className={toolbarSelectClass}
          >
            <option value="All">{t("inq.allStatuses")}</option>
            {STATUSES.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        }
        tabs={undefined}
        columnMenu
        onRefresh={() => void listings.refetch()}
        onExport={() => void exportCsv()}
        itemNoun="listings"
        emptyMessage={
          filtered
            ? t("adm.noListingsMatch")
            : t("adm.noListingsYetTheyAppear")
        }
      />
      <FormDialog
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewingId(null)}
        title={viewing ? `${viewing.product} · ${viewing.reference}` : ""}
        description={viewing ? (viewing.intent === "buy" ? t("dash.buyRequest") : t("dash.sellOffer")) : ""}
      >
        {viewing && (
          <div className="space-y-5">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <dt className="text-xs text-t-muted">{t("common.status")}</dt>
                <dd className="mt-0.5">
                  <StatusDot status={viewing.status} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-t-muted">{t("dash.brandTitle")}</dt>
                <dd className="mt-0.5 font-medium text-t-ink">{viewing.trader}</dd>
              </div>
              <div>
                <dt className="text-xs text-t-muted">{t("common.product")}</dt>
                <dd className="mt-0.5 font-medium text-t-ink">{viewing.product}</dd>
              </div>
              <div>
                <dt className="text-xs text-t-muted">{t("ml.posted")}</dt>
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
