import { Link } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { BadgeCheck, Eye } from "lucide-react";
import type { ReactNode } from "react";

import type { AdminUser } from "@/features/admin/api/admin.api";
import { AdminDataTable } from "@/features/admin/components/tables/admin-data-table";
import type { UserChange } from "@/features/admin/hooks/use-admin-users";
import { STAFF_ROLE_LABELS, TRADER_ROLE_LABELS, isStaffRole } from "@/features/admin/lib/roles";
import { formatDashDate } from "@/features/dashboard/data/dashboard";

import { StaffRoleBadge, StatusPill } from "./status-badges";
import { UserActions } from "./user-actions";
import { useLanguage } from "@/shared/i18n/use-language";

const column = createColumnHelper<AdminUser>();

/** Accounts and imported profiles in the admin table; filters and paging are server-side. */
export function UsersTable({
  users,
  currentUserId,
  pendingUserId,
  canManageStaff = false,
  onChange,
  onNotice,
  filters,
  loading = false,
  onRefresh,
  onExport,
  emptyMessage = "No users or imported profiles match your filters.",
}: {
  users: AdminUser[];
  currentUserId: string | undefined;
  /** The account a change is being saved for. */
  pendingUserId: string | null;
  /** Super admins may change staff roles and act on staff accounts. */
  canManageStaff?: boolean;
  onChange: (user: AdminUser, change: UserChange) => void;
  /** Shows the outcome of a profile claim action above the table. */
  onNotice?: (message: string) => void;
  /** The search and filter controls, shown in the table toolbar. */
  filters?: ReactNode;
  loading?: boolean;
  onRefresh?: () => void;
  onExport?: (users: AdminUser[]) => void;
  emptyMessage?: string;
}) {
  const { t } = useLanguage();
  const columns = [
    column.accessor("display_name", {
      header: t("dash.nav.account"),
      enableHiding: false,
      cell: ({ row }) => {
        const user = row.original;
        return (
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-t-ink">
              <Link
                to="/admin/users/$userId"
                params={{ userId: user.id }}
                className="font-medium hover:text-t-primary hover:underline"
              >
                {user.display_name}
              </Link>
              {user.verified && (
                <BadgeCheck className="h-4 w-4 text-t-success" aria-label={t("common.verified")} />
              )}
              {user.id === currentUserId && <span className="text-xs text-t-muted">{t("adm.you")}</span>}
            </div>
            <p className="truncate text-xs text-t-muted">
              {user.email ??
                (user.claim_blocked || !user.claim_phone
                  ? t("adm.legacyProfileClaimBlockedSet")
                  : t("adm.legacyClaimsWith", { phone: user.claim_phone }))}
            </p>
          </div>
        );
      },
    }),
    column.accessor(
      (user) => (isStaffRole(user.account_role) ? STAFF_ROLE_LABELS[user.account_role] : ""),
      {
        id: "access",
        header: t("about.glance.access"),
        cell: ({ row }) =>
          !row.original.has_account ? (
            <span className="text-t-muted">{t("adm.unclaimedProfile")}</span>
          ) : isStaffRole(row.original.account_role) ? (
            <StaffRoleBadge role={row.original.account_role} />
          ) : (
            <span className="text-t-muted">{t("dash.brandTitle")}</span>
          ),
      },
    ),
    column.accessor("role", {
      header: t("adm.tradesAs"),
      cell: ({ getValue }) => TRADER_ROLE_LABELS[getValue()],
    }),
    column.accessor("status", {
      header: t("common.status"),
      cell: ({ getValue }) => <StatusPill status={getValue()} />,
    }),
    column.accessor("active_listings", {
      header: t("adm.visibleListings"),
      meta: { align: "right" },
    }),
    column.accessor("created_at", {
      header: t("adm.joined"),
      cell: ({ getValue }) => (
        <span className="whitespace-nowrap">{formatDashDate(getValue())}</span>
      ),
    }),
    column.accessor("last_sign_in_at", {
      header: t("adm.lastSignIn"),
      enableSorting: false,
      cell: ({ getValue, row }) => {
        const date = getValue();
        return (
          <span className="whitespace-nowrap text-t-muted">
            {date ? formatDashDate(date) : row.original.has_account ? t("common.never") : t("adm.notClaimed")}
          </span>
        );
      },
    }),
    column.display({
      id: "actions",
      header: "",
      enableSorting: false,
      enableHiding: false,
      meta: { label: t("common.actions") },
      cell: ({ row }) => {
        const user = row.original;
        return (
          <div className="flex items-center justify-end gap-0.5">
            {/* Same look as the other tables' icon actions; opens the user's page. */}
            <Link
              to="/admin/users/$userId"
              params={{ userId: user.id }}
              aria-label={t("adm.viewNamed", { name: user.display_name })}
              title={t("common.view")}
              className="grid h-8 w-8 place-items-center rounded-lg text-t-primary transition-colors hover:bg-t-primary/10"
            >
              <Eye className="h-4 w-4" aria-hidden />
            </Link>
            <UserActions
              user={user}
              isSelf={user.id === currentUserId}
              pending={pendingUserId === user.id}
              canManageStaff={canManageStaff}
              onChange={(change) => onChange(user, change)}
              onNotice={onNotice}
            />
          </div>
        );
      },
    }),
  ];

  return (
    <AdminDataTable
      ariaLabel="Users and imported profiles"
      columns={columns}
      data={users}
      getRowId={(user) => user.id}
      initialSorting={[{ id: "created_at", desc: true }]}
      minWidth="900px"
      filters={filters}
      loading={loading}
      {...(onRefresh ? { onRefresh } : {})}
      {...(onExport ? { onExport } : {})}
      columnMenu
      hiddenColumns={["last_sign_in_at"]}
      emptyMessage={emptyMessage}
    />
  );
}
