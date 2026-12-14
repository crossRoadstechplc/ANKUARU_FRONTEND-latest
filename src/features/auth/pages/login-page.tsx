import { getRouteApi, Link, useRouter } from "@tanstack/react-router";

import { signOut } from "@/features/auth/api/auth.api";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { PhoneSignInForm } from "@/features/auth/components/phone-sign-in-form";
import { useSession } from "@/features/auth/hooks/use-session";
import type { AccountUser } from "@/features/auth/lib/session";
import { isStaffRole } from "@/features/admin/lib/roles";
import { useLanguage } from "@/shared/i18n/use-language";

const route = getRouteApi("/login");

/** Traders sign in with their phone number and a code; there is no separate registration. */
export function LoginPage() {
  const { next } = route.useSearch();
  const router = useRouter();
  const { user } = useSession();
  const { t } = useLanguage();
  const goAfterSignIn = async (account: AccountUser) => {
    if (isStaffRole(account.account_role)) {
      await signOut();
      throw new Error(t("auth.adminPortalOnly"));
    }
    router.history.push(next ?? "/dashboard");
  };

  return (
    <AuthLayout variant="trader" title={t("common.signIn")} footer={null}>
      {user && (
        <div
          className="mt-5 flex items-center justify-between gap-3 rounded-lg bg-t-soft px-3 py-2.5 text-sm"
          role="status"
        >
          <span className="min-w-0 truncate">
            {isStaffRole(user.account_role)
              ? t("auth.adminSignedInAs", { name: user.display_name })
              : t("auth.signedInAs", { name: user.display_name })}
          </span>
          <span className="flex shrink-0 gap-3">
            <Link
              to={isStaffRole(user.account_role) ? "/admin/login" : "/dashboard"}
              className="font-medium text-t-primary hover:underline"
            >
              {isStaffRole(user.account_role) ? t("auth.adminSignIn") : t("common.continue")}
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="font-medium text-t-muted hover:text-t-ink"
            >
              {t("common.signOut")}
            </button>
          </span>
        </div>
      )}

      <PhoneSignInForm onSignedIn={goAfterSignIn} />
    </AuthLayout>
  );
}
