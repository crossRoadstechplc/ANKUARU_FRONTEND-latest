import { getRouteApi } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";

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
const unclaimedRoute = getRouteApi("/admin/users/unclaimed");

/** Every account and imported profile, with a focused view for unclaimed profiles. */
export function AdminUsersPage() {
  const filters = route.useSearch();
  const navigate = route.useNavigate();
  const setFilters = useCallback(
    (next: AdminUserFilters) => void navigate({ search: next, replace: true }),
    [navigate],
  );
  return <UsersListPage filters={filters} setFilters={setFilters} />;
}

export function UnclaimedProfilesPage() {
  const filters = unclaimedRoute.useSearch();
  const navigate = unclaimedRoute.useNavigate();
  const setFilters = useCallback(
    (next: AdminUserFilters) =>
      void navigate({ search: { ...next, profile: "unclaimed" }, replace: true }),
    [navigate],
  );
  return (
    <UsersListPage
      filters={{ ...filters, profile: "unclaimed" }}
      setFilters={setFilters}
      unclaimedOnly
    />
  );
}

function UsersListPage({
  filters,
  setFilters,
  unclaimedOnly = false,
}: {
  filters: AdminUserFilters;
  setFilters: (next: AdminUserFilters) => void;
  unclaimedOnly?: boolean;
}) {
  const { user: me } = useSession();
  const canManageStaff = useAdminAccess().can("staff.manage");
  const list = useAdminUsers(filters);
  const change = useChangeUser();
  const [notice, setNotice] = useState("");
  const [pageIndex, setPageIndex] = useState(0);

  useEffect(() => {
    setPageIndex(0);
  }, [filters.q, filters.status, filters.account_role, unclaimedOnly]);

  const pages = list.data?.pages ?? [];
  const pageUsers = pages[pageIndex]?.items ?? [];
  const canGoNext =
    pageIndex + 1 < pages.length || (pageIndex === pages.length - 1 && list.hasNextPage);

  async function goToNextPage() {
    if (pageIndex + 1 < pages.length) {
      setPageIndex(pageIndex + 1);
      return;
    }
    if (!list.hasNextPage || list.isFetchingNextPage) return;
    const result = await list.fetchNextPage();
    if (result.isSuccess) setPageIndex(result.data.pages.length - 1);
  }

  return (
    <>
      <AdminPageHeader
        title={unclaimedOnly ? "Unclaimed profiles" : "Users"}
        description={
          unclaimedOnly
            ? "Imported trader profiles that have not yet been claimed with phone verification."
            : "Registered accounts: verify, suspend, and manage staff access."
        }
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
                ? `More users and profiles could not be loaded: ${list.error.message}`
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

      {unclaimedOnly && !list.isPending && !list.isError && (
        <div className="mb-4 grid gap-3 sm:grid-cols-2" aria-label="Unclaimed profile totals">
          <div className="rounded-xl border border-t-border bg-t-surface p-4">
            <p className="text-sm text-t-muted">Unclaimed profiles</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-t-ink">
              {(list.totalCount ?? list.users.length).toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-t-border bg-t-surface p-4">
            <p className="text-sm text-t-muted">Visible listings</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-t-ink">
              {(
                list.totalListings ??
                list.users.reduce((sum, user) => sum + user.active_listings, 0)
              ).toLocaleString()}
            </p>
          </div>
        </div>
      )}

      <UsersTable
        users={pageUsers}
        currentUserId={me?.id}
        canManageStaff={canManageStaff}
        pendingUserId={change.isPending ? (change.variables?.user.id ?? null) : null}
        onChange={(user, update) => {
          setNotice("");
          change.mutate({ user, change: update });
        }}
        onNotice={setNotice}
        filters={<UsersToolbar filters={filters} onChange={setFilters} />}
        loading={list.isPending}
        onRefresh={() => void list.refetch()}
        onExport={(users) =>
          downloadCsv(
            "users",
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
              user.email ?? "",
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
          unclaimedOnly
            ? filters.q || filters.status
              ? "No unclaimed profiles match these filters. Try another name or clear the filters."
              : "No unclaimed profiles."
            : filters.q || filters.account_role || filters.status
              ? "No accounts match these filters. Try another name or email, or clear the filters."
              : "No user accounts yet."
        }
      />
      {(pageIndex > 0 || canGoNext) && !list.isPending && (
        <nav
          aria-label={unclaimedOnly ? "Unclaimed profiles pagination" : "Users pagination"}
          className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-t-ink/80"
        >
          <span className="tabular-nums">Page {pageIndex + 1}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPageIndex((current) => Math.max(0, current - 1))}
              disabled={pageIndex === 0 || list.isFetchingNextPage}
              className="h-8 rounded-md border border-t-border bg-t-surface px-3 text-sm text-t-ink hover:border-t-primary/60 hover:text-t-primary disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => void goToNextPage()}
              disabled={!canGoNext || list.isFetchingNextPage}
              className="h-8 rounded-md border border-t-border bg-t-surface px-3 text-sm text-t-ink hover:border-t-primary/60 hover:text-t-primary disabled:opacity-50"
            >
              {list.isFetchingNextPage ? "Loading…" : "Next"}
            </button>
          </div>
        </nav>
      )}
    </>
  );
}
