import { createColumnHelper } from "@tanstack/react-table";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { useState } from "react";

import {
  fetchAdminVerifications,
  reviewVerification,
  type VerificationRequest,
} from "@/features/admin/api/admin.api";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { FormDialog } from "@/features/admin/components/page/form-dialog";
import {
  AdminDataTable,
  toolbarSelectClass,
} from "@/features/admin/components/tables/admin-data-table";
import {
  AvatarCell,
  HoverButton,
  IconAction,
  RowActions,
  StatusDot,
} from "@/features/admin/components/tables/table-cells";
import { downloadCsv } from "@/features/admin/components/tables/table-utils";
import { FormAlert } from "@/features/auth/components/form-alert";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import { queryKeys } from "@/shared/api/query-keys";
import { useLanguage } from "@/shared/i18n/use-language";
import { translate } from "@/shared/i18n/translate";

const column = createColumnHelper<VerificationRequest>();
type StatusTab = "Pending" | "Approved" | "Declined" | "all";
type TypeFilter = "all" | VerificationRequest["verification_type"];

const typeLabel = (type: VerificationRequest["verification_type"]) =>
  translate(type === "business" ? "adm.business" : "adm.individual");

/** Trader verification (KYC) requests: review pending ones, look back at decided ones. */
export function AdminVerificationPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const requests = useQuery({
    queryKey: queryKeys.admin.verifications,
    queryFn: fetchAdminVerifications,
  });
  const review = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "Approved" | "Declined" }) =>
      reviewVerification(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.verifications }),
  });
  const [tab] = useState<StatusTab>("Pending");
  const [type, setType] = useState<TypeFilter>("all");
  const [viewingId, setViewingId] = useState<string | null>(null);

  const all = requests.data ?? [];
  const ofType = all.filter((request) => type === "all" || request.verification_type === type);
  const rows = ofType.filter((request) => tab === "all" || request.status === tab);
  const pending = all.filter((request) => request.status === "Pending");
  const viewing = all.find((request) => request.id === viewingId) ?? null;

  const decide = (request: VerificationRequest, status: "Approved" | "Declined") =>
    review.mutate({ id: request.id, status }, { onSuccess: () => setViewingId(null) });
  const busyWith = (request: VerificationRequest, status: "Approved" | "Declined") =>
    review.isPending && review.variables?.id === request.id && review.variables.status === status;

  const columns = [
    column.accessor("trader_name", {
      header: "Trader",
      enableHiding: false,
      cell: ({ row }) => (
        <AvatarCell name={row.original.trader_name} sub={row.original.trader_id} mono />
      ),
    }),
    column.accessor((request) => typeLabel(request.verification_type), {
      id: "type",
      header: "Type",
    }),
    column.accessor("document_summary", {
      header: "Documents",
      enableSorting: false,
      cell: ({ getValue }) => (
        <p className="max-w-md truncate text-t-ink" title={getValue()}>
          {getValue()}
        </p>
      ),
    }),
    column.accessor("status", {
      header: "Status",
      cell: ({ getValue }) => <StatusDot status={getValue()} />,
    }),
    column.accessor("created_at", {
      header: "Submitted",
      cell: ({ getValue }) => (
        <span className="whitespace-nowrap">{formatDashDate(getValue())}</span>
      ),
    }),
    column.display({
      id: "actions",
      header: "",
      enableHiding: false,
      meta: { label: "Actions", className: "whitespace-nowrap" },
      cell: ({ row }) => {
        const request = row.original;
        return (
          <RowActions>
            <HoverButton
              label={t("adm.viewRequestOf", { name: request.trader_name })}
              text={t("common.view")}
              onClick={() => setViewingId(request.id)}
            />
            {request.status === "Pending" && (
              <>
                <IconAction
                  label={t("adm.declineRequestOf", { name: request.trader_name })}
                  title={t("adm.decline")}
                  icon={X}
                  tone="danger"
                  onClick={() => decide(request, "Declined")}
                  disabled={review.isPending}
                  busy={busyWith(request, "Declined")}
                />
                <IconAction
                  label={t("adm.approveRequestOf", { name: request.trader_name })}
                  title={t("adm.approve")}
                  icon={Check}
                  tone="success"
                  onClick={() => decide(request, "Approved")}
                  disabled={review.isPending}
                  busy={busyWith(request, "Approved")}
                />
              </>
            )}
          </RowActions>
        );
      },
    }),
  ];

  return (
    <>
      <AdminPageHeader title="KYC" count={requests.data ? pending.length : undefined} />
      {requests.isError && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <FormAlert
            message={t("adm.verificationFailed", { error: requests.error.message })}
          />
          <button
            type="button"
            onClick={() => void requests.refetch()}
            className="h-9 rounded-lg border border-t-border px-3 text-sm font-medium hover:bg-t-bg"
          >
            {t("common.retry")}
          </button>
        </div>
      )}
      {review.isError && (
        <div className="mb-4">
          <FormAlert message={t("adm.requestUpdateFailed", { error: review.error.message })} />
        </div>
      )}

      <AdminDataTable
        ariaLabel="Verification requests awaiting review"
        columns={columns}
        data={rows}
        loading={requests.isPending}
        getRowId={(request) => request.id}
        initialSorting={[{ id: "created_at", desc: true }]}
        minWidth="900px"
        search={{
          placeholder: "Search traders…",
          text: (request) => `${request.trader_name} ${request.document_summary}`,
        }}
        filters={
          <select
            aria-label={t("adm.verificationType")}
            value={type}
            onChange={(event) => setType(event.target.value as TypeFilter)}
            className={toolbarSelectClass}
          >
            <option value="all">{t("res.allTypes")}</option>
            <option value="individual">{t("adm.individual")}</option>
            <option value="business">{t("adm.business")}</option>
          </select>
        }
        tabs={undefined}
        onRefresh={() => void requests.refetch()}
        onExport={(list) =>
          downloadCsv(
            "kyc-requests",
            ["Trader", "Trader ID", "Type", "Documents", "Status", "Submitted"],
            list.map((request) => [
              request.trader_name,
              request.trader_id,
              typeLabel(request.verification_type),
              request.document_summary,
              request.status,
              request.created_at.slice(0, 10),
            ]),
          )
        }
        columnMenu
        itemNoun="requests"
        pageSize={10}
        emptyMessage={
          tab === "Pending"
            ? t("adm.thereAreNoVerificationRequests")
            : t("adm.noRequestsHere")
        }
      />

      <FormDialog
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewingId(null)}
        title={viewing ? viewing.trader_name : ""}
        description={
          viewing
            ? t("adm.typeVerificationSubmitted", { type: typeLabel(viewing.verification_type), date: formatDashDate(viewing.created_at) })
            : ""
        }
      >
        {viewing && (
          <div className="space-y-5">
            <div className="flex items-center gap-3 text-sm">
              <StatusDot status={viewing.status} />
              <span className="text-t-ink">{viewing.document_summary}</span>
            </div>
            {Object.keys(viewing.details).length > 0 ? (
              <dl className="grid gap-x-6 gap-y-3 rounded-lg border border-t-border p-4 sm:grid-cols-2">
                {Object.entries(viewing.details).map(([key, value]) => (
                  <div key={key}>
                    <dt className="text-xs capitalize text-t-muted">{key.replaceAll("_", " ")}</dt>
                    <dd className="mt-0.5 break-words text-sm text-t-ink">{value || "—"}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-t-muted">{t("adm.noExtraDetailsWereSubmitted")}</p>
            )}
            {viewing.status === "Pending" && (
              <div className="flex justify-end gap-2 border-t border-t-border pt-4">
                <button
                  type="button"
                  onClick={() => decide(viewing, "Declined")}
                  disabled={review.isPending}
                  className="h-10 rounded-lg border border-t-border px-4 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                >
                  {busyWith(viewing, "Declined") ? t("adm.declining") : t("adm.decline")}
                </button>
                <button
                  type="button"
                  onClick={() => decide(viewing, "Approved")}
                  disabled={review.isPending}
                  className="h-10 rounded-lg bg-t-primary px-5 text-sm font-semibold text-[var(--t-on-primary)] hover:bg-t-primary/90 disabled:opacity-60"
                >
                  {busyWith(viewing, "Approved") ? t("adm.approving") : t("adm.approve")}
                </button>
              </div>
            )}
          </div>
        )}
      </FormDialog>
    </>
  );
}
