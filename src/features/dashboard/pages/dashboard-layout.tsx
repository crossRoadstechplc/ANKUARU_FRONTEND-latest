import { Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";

import { signOut } from "@/features/auth/api/auth.api";
import { SignInRequired } from "@/features/auth/components/sign-in-required";
import { useSession } from "@/features/auth/hooks/use-session";
import { TraderShell } from "@/features/dashboard/components/shell/trader-shell";
import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { isStaffRole } from "@/features/admin/lib/roles";

export function DashboardLayout() {
  const { status, user } = useSession();
  const navigate = useNavigate();
  const href = useRouterState({ select: (state) => state.location.href });

  // Staff accounts belong in the admin console.
  useEffect(() => {
    if (status === "signed-in" && isStaffRole(user?.account_role) && href.startsWith("/dashboard"))
      void navigate({ to: "/admin", replace: true });
  }, [status, user?.account_role, navigate, href]);

  // Signed-out visitors sign in right here, in the sign-in modal.
  if (status === "signed-out") return <SignInRequired message="Sign in to open your dashboard." />;
  if (status === "signed-in" && isStaffRole(user?.account_role)) return null;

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
