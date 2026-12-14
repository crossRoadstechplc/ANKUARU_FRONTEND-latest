import { useSession } from "@/features/auth/hooks/use-session";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";

import { SignInRequired } from "./sign-in-required";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * Stands in for a signed-in-only detail page: the sign-in modal opens over it.
 * Right after signing in, the route still holds its signed-out result while it
 * reloads; the "sign in" message would flash then, so only signed-out visitors see it.
 */
export function SignInGate() {
  const { status } = useSession();
  const { t } = useLanguage();
  return (
    <MarketplaceShell>
      {status === "signed-out" ? (
        <SignInRequired message={t("auth.signInForDetails")} />
      ) : (
        <div className="min-h-[70dvh] bg-t-bg" aria-busy="true" />
      )}
    </MarketplaceShell>
  );
}
