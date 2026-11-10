import { Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";

import { signOut } from "@/features/auth/api/auth.api";
import { useSession } from "@/features/auth/hooks/use-session";
import { TraderShell } from "@/features/dashboard/components/shell/trader-shell";
import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { isStaffRole } from "@/features/admin/lib/roles";

export function DashboardLayout() {
  const { status, user } = useSession();
  const navigate = useNavigate();
  const href = useRouterState({ select: (state) => state.location.href });

  // Signed-out visitors (including after "Sign out" here) go to sign in, then come back.
  useEffect(() => {
    // This layout stays mounted while the redirect runs, so only redirect from dashboard
    // pages; otherwise `href` is already the login page and the redirect would loop.
    if (status === "signed-out" && href.startsWith("/dashboard")) {
      void navigate({ to: "/login", search: { next: href }, replace: true });
      return;
    }
    if (status === "signed-in" && isStaffRole(user?.account_role) && href.startsWith("/dashboard"))
      void navigate({ to: "/admin", replace: true });
  }, [status, user?.account_role, navigate, href]);

  if (status === "signed-out" || (status === "signed-in" && isStaffRole(user?.account_role)))
    return null;

  return (
    <TraderShell
      user={user}
      onSignOut={() => {
        void signOut();
        void navigate({ to: "/" });
      }}
    >
      {status === "signed-in" ? <Outlet /> : <DashboardContentSkeleton />}
    </TraderShell>
  );
}
