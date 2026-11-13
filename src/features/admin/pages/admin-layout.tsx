import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";

import { currentNav, requiredPermission } from "@/features/admin/components/shell/admin-nav";
import { AdminShell } from "@/features/admin/components/shell/admin-shell";
import { useAdminAccess } from "@/features/admin/hooks/use-admin-access";
import { useAdminUiStore } from "@/features/admin/stores/admin-ui-store";
import { refreshAccount, signOut } from "@/features/auth/api/auth.api";
import { useSession } from "@/features/auth/hooks/use-session";
import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { isStaffRole } from "@/features/admin/lib/roles";

/** Admin pages require an admin account; the sign-in page renders on its own. */
export function AdminLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const href = useRouterState({ select: (state) => state.location.href });
  const navigate = useNavigate();
  const { status, user } = useSession();
  const onLoginPage = pathname === "/admin/login" || pathname === "/admin/login/";
  const isAdmin = isStaffRole(user?.account_role);
  const access = useAdminAccess();
  const needed = requiredPermission(pathname);
  const visit = useAdminUiStore((state) => state.visit);

  // Remember menu pages opened, for "Recent" in the ⌘K menu and on the dashboard.
  useEffect(() => {
    const page = currentNav(pathname);
    if (page && page.item.to !== "/admin") visit(page.item.to);
  }, [pathname, visit]);

  // The stored role dates from sign-in; confirm it is still current.
  useEffect(() => {
    if (!onLoginPage && status === "signed-in") void refreshAccount();
  }, [onLoginPage, status]);

  // Only administrators see the workspace; everyone else signs in as one first.
  // While leaving the admin area (e.g. "Back to home") this layout is briefly
  // still mounted with the new location, so only guard /admin paths.
  const inAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  useEffect(() => {
    if (!inAdmin || onLoginPage || status === "unknown" || isAdmin) return;
    void navigate({ to: "/admin/login", search: { next: href }, replace: true });
  }, [inAdmin, onLoginPage, status, isAdmin, navigate, href]);

  if (onLoginPage) return <Outlet />;
  if (status !== "unknown" && !isAdmin) return null;

  return (
    <AdminShell
      user={user}
      onSignOut={() => {
        void signOut();
        void navigate({ to: "/admin/login" });
      }}
    >
      {!isAdmin || (needed && !access.loaded) ? (
        <DashboardContentSkeleton />
      ) : needed && !access.can(needed) ? (
        <NoAccess />
      ) : (
        <>
          {/* Sample-data pages are out of the menu; anyone who opens one is told so. */}
          {currentNav(pathname)?.item.demo && (
            <p
              role="note"
              className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              <strong>Sample data.</strong> This page isn&apos;t connected to real figures yet, so
              it&apos;s hidden from the menu. Don&apos;t rely on its numbers.
            </p>
          )}
          <Outlet />
        </>
      )}
    </AdminShell>
  );
}

/** A staff page this role may not open, e.g. from an old link or bookmark. */
function NoAccess() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-t-border bg-t-surface p-8 text-center">
      <h1 className="font-display text-lg font-semibold text-t-ink">No access to this page</h1>
      <p className="mt-2 text-sm text-t-muted">
        Your staff role does not include this area. Ask a super admin if you need it.
      </p>
      <Link
        to="/admin"
        className="mt-5 inline-flex min-h-10 items-center rounded-xl bg-t-primary px-4 text-sm font-semibold text-white"
      >
        Back to the dashboard
      </Link>
    </div>
  );
}
