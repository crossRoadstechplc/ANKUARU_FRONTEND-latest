import { getRouteApi } from "@tanstack/react-router";
import { useCallback, useState } from "react";

import type { AdminUserFilters } from "@/features/admin/api/admin.api";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { AddStaffDialog } from "@/features/admin/components/users/add-staff-dialog";
import { CreateTraderDialog } from "@/features/admin/components/users/create-trader-dialog";
import { UsersTable } from "@/features/admin/components/users/users-table";
import { UsersToolbar } from "@/features/admin/components/users/users-toolbar";
import { useAdminAccess } from "@/features/admin/hooks/use-admin-access";
import { useAdminUsers, useChangeUser } from "@/features/admin/hooks/use-admin-users";
import { downloadCsv } from "@/features/admin/components/tables/table-utils";
import { STAFF_ROLE_LABELS, TRADER_ROLE_LABELS, isStaffRole } from "@/features/admin/lib/roles";
import { useSession } from "@/features/auth/hooks/use-session";
import { FormAlert } from "@/features/auth/components/form-alert";

const route = getRouteApi("/admin/users/");

/** Every account: search, verify, suspend, and (for super admins) staff roles. */
export function AdminUsersPage() {
  const filters = route.useSearch();
  const navigate = route.useNavigate();
  const { user: me } = useSession();
  const canManageStaff = useAdminAccess().can("staff.manage");
  const list = useAdminUsers(filters);
  const change = useChangeUser();
  const [notice, setNotice] = useState("");

  const setFilters = useCallback(
    (next: AdminUserFilters) => void navigate({ search: next, replace: true }),
    [navigate],
  );

  return (
    <>
      <AdminPageHeader
        title="Users"
        description="Every account on the marketplace: verify, suspend, and manage staff access."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <CreateTraderDialog onCreated={(name) => setNotice(`${name}'s account is ready.`)} />
            {canManageStaff && (
              <AddStaffDialog
                onAdded={(name, role) => setNotice(`${name} is now a ${STAFF_ROLE_LABELS[role]}.`)}
              />
            )}
          </div>
        }
      />
      <p
        role="status"
        aria-live="polite"
        className="mb-3 text-sm font-semibold text-t-success empty:hidden"
      >
        {notice}
      </p>
      {change.error && (
        <div className="mb-3">
          <FormAlert message={change.error.message} />
        </div>
      )}
      {list.isError && (
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <FormAlert
            message={
              list.users.length
                ? `More accounts could not be loaded: ${list.error.message}`
                : list.error.message
            }
          />
          <button
            type="button"
            onClick={() => void list.refetch()}
            className="h-9 rounded-lg border border-t-border px-3 text-sm font-medium hover:bg-t-bg"
          >
            Try again
          </button>
        </div>
      )}
      {list.isPending && (
        <span role="status" className="sr-only">
          Loading users
        </span>
      )}

      <UsersTable
        users={list.users}
        currentUserId={me?.id}
        canManageStaff={canManageStaff}
        pendingUserId={change.isPending ? (change.variables?.user.id ?? null) : null}
        onChange={(user, update) => {
          setNotice("");
          change.mutate({ user, change: update });
        }}
        filters={<UsersToolbar filters={filters} onChange={setFilters} />}
        loading={list.isPending}
        onRefresh={() => void list.refetch()}
        onExport={(users) =>
          downloadCsv(
            "accounts",
            [
              "Name",
              "Email",
              "Access",
              "Trades as",
              "Status",
              "Verified",
              "Live listings",
              "Joined",
            ],
            users.map((user) => [
              user.display_name,
              user.email,
              isStaffRole(user.account_role) ? STAFF_ROLE_LABELS[user.account_role] : "Trader",
              TRADER_ROLE_LABELS[user.role],
              user.status,
              user.verified ? "Yes" : "No",
              user.active_listings,
              user.created_at.slice(0, 10),
            ]),
          )
        }
        emptyMessage={
          filters.q || filters.account_role || filters.status
            ? "No accounts match these filters. Try another name or email, or clear the filters."
            : "No accounts yet."
        }
      />
      {(list.hasNextPage || list.users.length > 0) && !list.isPending && (
        <div className="mt-3 flex flex-wrap items-center justify-end gap-3 text-sm text-t-ink/80">
          <span className="tabular-nums">{list.users.length.toLocaleString()} accounts loaded</span>
          {list.hasNextPage && (
            <button
              type="button"
              onClick={() => void list.fetchNextPage()}
              disabled={list.isFetchingNextPage}
              className="h-8 rounded-md border border-t-border bg-t-surface px-3 text-sm text-t-ink hover:border-t-primary/60 hover:text-t-primary disabled:opacity-60"
            >
              {list.isFetchingNextPage ? "Loading…" : "Load more"}
            </button>
          )}
        </div>
      )}
    </>
  );
}
