import type { ReactNode } from "react";

import { useSession } from "@/features/auth/hooks/use-session";

import { SignInRequired } from "./sign-in-required";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * Shows its children only to signed-in visitors. Everyone else signs in right
 * here, in the sign-in modal, and then sees the page.
 */
export function RequireSignIn({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const { t } = useLanguage();

  if (status === "signed-out") return <SignInRequired />;
  if (status !== "signed-in") {
    return (
      <div className="theme-digital grid min-h-dvh place-items-center bg-t-bg" role="status">
        <span className="h-10 w-10 animate-spin rounded-full border-4 border-t-soft border-t-t-primary" />
        <span className="sr-only">{t("auth.checkingAccount")}</span>
      </div>
    );
  }
  return <>{children}</>;
}
