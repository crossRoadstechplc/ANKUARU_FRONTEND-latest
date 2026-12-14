import { getRouteApi, useRouter } from "@tanstack/react-router";

import { signOut } from "@/features/auth/api/auth.api";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import type { AccountUser } from "@/features/auth/lib/session";
import { isStaffRole } from "@/features/admin/lib/roles";
import { useLanguage } from "@/shared/i18n/use-language";

const route = getRouteApi("/admin/login");

/** Administrators sign in with their own account, which must have the admin role. */
export function AdminLoginPage() {
  const { t } = useLanguage();
  const { next } = route.useSearch();
  const router = useRouter();

  const enter = async (user: AccountUser) => {
    if (!isStaffRole(user.account_role)) {
      // Don't leave a trader session behind on the admin sign-in page.
      await signOut();
      throw new Error("adm.noAdminAccess");
    }
    router.history.push(next ?? "/admin");
  };

  return (
    <AuthLayout
      variant="admin"
      title={t("auth.adminSignIn")}
      footer={
        <a href="/login" className="font-medium text-t-primary hover:underline">
          {t("adm.traderSignIn")}
        </a>
      }
    >
      <SignInForm onSignedIn={enter} />
    </AuthLayout>
  );
}
