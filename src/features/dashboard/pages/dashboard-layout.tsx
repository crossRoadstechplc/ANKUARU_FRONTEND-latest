import { Navigate, Outlet, useNavigate } from "@tanstack/react-router";

import { signOut } from "@/features/auth/api/auth.api";
import { SignInRequired } from "@/features/auth/components/sign-in-required";
import { useSession } from "@/features/auth/hooks/use-session";
import { TraderShell } from "@/features/dashboard/components/shell/trader-shell";
import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { isStaffRole } from "@/features/admin/lib/roles";
import { useLanguage } from "@/shared/i18n/use-language";

export function DashboardLayout() {
  const { t } = useLanguage();
  const { status, user } = useSession();
  const navigate = useNavigate();

  // Staff accounts belong in the admin console.
  if (status === "signed-in" && isStaffRole(user?.account_role)) {
    return <Navigate to="/admin" replace />;
  }
  // Signed-out visitors sign in right here, in the sign-in modal.
  if (status === "signed-out") return <SignInRequired message={t("dash.signInToOpen")} />;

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
