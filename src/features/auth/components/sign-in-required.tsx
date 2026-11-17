import { Link, useRouter } from "@tanstack/react-router";
import { LockKeyhole } from "lucide-react";
import { useEffect, useRef } from "react";

import { readSession } from "@/features/auth/lib/session";
import { openSignIn, useSignInModal } from "@/features/auth/stores/sign-in-modal-store";

/**
 * Stands in for a page that needs a signed-in trader: it opens the sign-in modal
 * right here, and the page shows itself once the visitor has signed in. Closing
 * the modal instead goes back to the previous page.
 */
export function SignInRequired({ message = "Sign in to see this page." }: { message?: string }) {
  const router = useRouter();
  const open = useSignInModal((state) => state.open);
  const opened = useRef(false);

  useEffect(() => {
    openSignIn();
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
        <p className="mt-4 font-semibold">{message}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => openSignIn()}
            className="ank-btn inline-flex min-h-11 items-center rounded-xl bg-t-primary px-5 text-sm font-semibold text-white"
          >
            Sign in
          </button>
          <Link
            to="/"
            className="ank-btn inline-flex min-h-11 items-center rounded-xl border border-t-border px-5 text-sm font-semibold"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Thrown by route guards when the visitor must sign in; routes render `SignInRequired`. */
export class SignInRequiredError extends Error {
  constructor() {
    super("Sign in required");
    this.name = "SignInRequiredError";
  }
}
