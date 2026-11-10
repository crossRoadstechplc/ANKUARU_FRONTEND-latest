import { getRouteApi, useRouter } from "@tanstack/react-router";

import { signOut } from "@/features/auth/api/auth.api";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import type { AccountUser } from "@/features/auth/lib/session";
import { isStaffRole } from "@/features/admin/lib/roles";

const route = getRouteApi("/admin/login");

/** Administrators sign in with their own account, which must have the admin role. */
export function AdminLoginPage() {
  const { next } = route.useSearch();
  const router = useRouter();

  const enter = async (user: AccountUser) => {
    if (!isStaffRole(user.account_role)) {
      // Don't leave a trader session behind on the admin sign-in page.
      await signOut();
      throw new Error("This account does not have admin access.");
    }
    router.history.push(next ?? "/admin");
  };

  return (
    <AuthLayout
      variant="admin"
      title="Admin sign in"
      footer={
        <a href="/login" className="font-medium text-t-primary hover:underline">
          Trader sign in
        </a>
      }
    >
      <SignInForm onSignedIn={enter} />
    </AuthLayout>
  );
}
