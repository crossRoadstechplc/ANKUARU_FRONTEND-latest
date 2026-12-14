import { useInfiniteQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import { LoaderCircle } from "lucide-react";
import { useState } from "react";

import {
  fetchAdminActivity,
  type ActivityArea,
  type ActivityEvent,
} from "@/features/admin/api/admin.api";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { btnGhost } from "@/features/admin/components/page/buttons";
import {
  AdminDataTable,
  toolbarSelectClass,
} from "@/features/admin/components/tables/admin-data-table";
import { AvatarCell } from "@/features/admin/components/tables/table-cells";
import { FormAlert } from "@/features/auth/components/form-alert";
import { actionLabel } from "@/features/admin/lib/activity-labels";
import { queryKeys } from "@/shared/api/query-keys";
import { cn } from "@/shared/lib/utils";
import { dateFormat, translate } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

const AREAS: { value: ActivityArea | "all"; label: string }[] = [
  { value: "all", label: "All areas" },
  { value: "listings", label: "Listings" },
  { value: "content", label: "News, tenders & events" },
  { value: "kyc", label: "KYC" },
  { value: "users", label: "Users & profiles" },
  { value: "staff", label: "Staff & roles" },
  { value: "catalog", label: "Products & prices" },
  { value: "settings", label: "Settings" },
  { value: "inquiries", label: "Inquiries" },
];

const TARGET_NAMES: Record<string, string> = {
  news_post: "Post",
  listing: "Listing",
  trader: "Trader",
  account: "Account",
  verification_request: "KYC request",
  product: "Product",
  setting: "Setting",
  role: "Role",
};

const when = dateFormat({ dateStyle: "medium", timeStyle: "short" });

const column = createColumnHelper<ActivityEvent>();
const columns = [
  column.accessor("created_at", {
    header: "When",
    cell: (info) => (
      <span className="whitespace-nowrap text-t-muted">
        {when.format(new Date(info.getValue()))}
      </span>
    ),
  }),
  column.accessor((event) => event.actor_name ?? event.actor_id, {
    id: "actor",
    header: "Who",
    cell: ({ row: { original: event } }) => (
      <AvatarCell
        name={event.actor_name ?? translate("adm.unknownStaffMember")}
        sub={event.actor_email ?? event.actor_id}
      />
    ),
  }),
  column.accessor((event) => actionLabel(event.action), {
    id: "action",
    header: "What",
    cell: (info) => <span className="text-t-ink">{info.getValue<string>()}</span>,
  }),
  column.accessor((event) => event.target_label ?? event.target_id, {
    id: "target",
    header: "On",
    enableSorting: false,
    cell: ({ row: { original: event } }) => (
      <div className="min-w-0 max-w-xs">
        <p className="truncate text-t-ink">{event.target_label ?? event.target_id}</p>
        <p className="text-xs text-t-muted">
          {TARGET_NAMES[event.target_type] ?? event.target_type.replace(/_/g, " ")}
          {!event.target_label && " · no longer exists or has no name"}
        </p>
      </div>
    ),
  }),
];

/** The audit trail: every staff action, newest first, filterable by area. */
export function AdminActivityPage() {
  const { t } = useLanguage();
  const [area, setArea] = useState<ActivityArea | "all">("all");
  const activity = useInfiniteQuery({
    queryKey: queryKeys.admin.activity({ area }),
    queryFn: ({ pageParam }) => fetchAdminActivity(area, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
  });
  const events = activity.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <>
      <AdminPageHeader title={t("ptitle.activityLog")} />
      {activity.error && (
        <div className="mb-4">
          <FormAlert message={`The activity log could not be loaded: ${activity.error.message}`} />
        </div>
      )}
      <AdminDataTable
        ariaLabel="Staff activity"
        title={t("dash.nav.activity")}
        itemNoun="actions"
        columns={columns}
        data={events}
        getRowId={(event) => event.id}
        loading={activity.isPending}
        onRefresh={() => void activity.refetch()}
        emptyMessage={t("adm.noStaffActivityRecordedYet")}
        search={{
          placeholder: "Search staff or what they changed",
          text: (event) =>
            `${event.actor_name ?? ""} ${event.actor_email ?? ""} ${actionLabel(event.action)} ${event.target_label ?? event.target_id}`,
        }}
        filters={
          <select
            aria-label={t("forex.chartArea")}
            value={area}
            onChange={(event) => setArea(event.target.value as ActivityArea | "all")}
            className={toolbarSelectClass}
          >
            {AREAS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        }
      />
      {activity.hasNextPage && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => void activity.fetchNextPage()}
            disabled={activity.isFetchingNextPage}
            className={cn(btnGhost, "h-10 border border-t-border px-4 text-sm text-t-ink")}
          >
            {activity.isFetchingNextPage && (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
            )}
            {t("adm.loadOlderActivity")}
          </button>
        </div>
      )}
    </>
  );
}
