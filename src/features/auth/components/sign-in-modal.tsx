import { useRouter } from "@tanstack/react-router";

import { signOut } from "@/features/auth/api/auth.api";
import type { AccountUser } from "@/features/auth/lib/session";
import { useSignInModal } from "@/features/auth/stores/sign-in-modal-store";
import { isStaffRole } from "@/features/admin/lib/roles";
import { BrandLogo } from "@/shared/components/layout/brand-logo";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/components/ui/dialog";

import { PhoneSignInForm } from "./phone-sign-in-form";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * Trader sign-in in a modal over the current page, so signing in never leaves it.
 * Mounted once at the app root and opened with `openSignIn()`.
 */
export function SignInModal() {
  const { open, next, hide } = useSignInModal();
  const router = useRouter();
  const { t } = useLanguage();

  const onSignedIn = async (account: AccountUser) => {
    if (isStaffRole(account.account_role)) {
      await signOut();
      throw new Error(t("auth.adminPortalOnly"));
    }
    hide();
    if (next) router.history.push(next);
    // Pages that needed a sign-in load their content now.
    else await router.invalidate();
  };

  return (
    <Dialog open={open} onOpenChange={(value) => !value && hide()}>
      <DialogContent className="theme-digital trader-console max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-xl border-t-border bg-t-surface p-6 font-sans text-t-ink sm:p-8">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <DialogTitle className="text-center text-xl font-semibold tracking-tight">
          {t("common.signIn")}
        </DialogTitle>
        <DialogDescription className="sr-only">
          {t("auth.modalDescription")}
        </DialogDescription>
        {/* A fresh form each time the modal opens. */}
        {open && <PhoneSignInForm onSignedIn={onSignedIn} />}
      </DialogContent>
    </Dialog>
  );
}
