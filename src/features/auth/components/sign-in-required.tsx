import { Link, useRouter } from "@tanstack/react-router";
import { LockKeyhole } from "lucide-react";
import { useEffect, useRef } from "react";

import { readSession } from "@/features/auth/lib/session";
import { openSignIn, useSignInModal } from "@/features/auth/stores/sign-in-modal-store";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * Stands in for a page that needs a signed-in trader: it opens the sign-in modal
 * right here, and the page shows itself once the visitor has signed in. Closing
 * the modal instead goes back to the previous page.
 */
export function SignInRequired({ message }: { message?: string }) {
  const { t } = useLanguage();
  const router = useRouter();
  const open = useSignInModal((state) => state.open);
  const opened = useRef(false);

  // Already signed in (the page is reloading after a sign-in): don't ask again.
  useEffect(() => {
    if (!readSession()) openSignIn("gated_page");
  }, []);

  // Closing the modal without signing in leaves this locked page: back to where the
  // visitor came from (or home), instead of stranding them on a "sign in" placeholder.
  useEffect(() => {
    if (open) {
      opened.current = true;
      return;
    }
    if (!opened.current || readSession()) return;
    opened.current = false;
    if (router.history.canGoBack()) router.history.back();
    else void router.navigate({ to: "/", replace: true });
  }, [open, router]);

  return (
    <div className="theme-digital grid min-h-[70dvh] place-items-center bg-t-bg px-4 py-16 font-sans text-t-ink">
      <div className="max-w-sm text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-t-primary/10 text-t-primary">
          <LockKeyhole className="h-6 w-6" aria-hidden />
        </span>
        <p className="mt-4 font-semibold">{message ?? t("auth.signInToSee")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => (readSession() ? void router.invalidate() : openSignIn("gated_page"))}
            className="ank-btn inline-flex min-h-11 items-center rounded-xl bg-t-primary px-5 text-sm font-semibold text-white"
          >
            {t("common.signIn")}
          </button>
          <Link
            to="/"
            className="ank-btn inline-flex min-h-11 items-center rounded-xl border border-t-border px-5 text-sm font-semibold"
          >
            {t("auth.backHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}
