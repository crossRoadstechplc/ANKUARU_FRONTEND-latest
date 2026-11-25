import { openPostListing } from "@/features/marketplace/stores/post-listing-modal-store";
import { SignInLink } from "@/features/auth/components/sign-in-link";
import { Link } from "@tanstack/react-router";

/** Thin top bar — Ashewa-style secondary links above primary chrome. */
export function UtilityStrip() {
  return (
    <div className="hidden border-b border-t-border/60 bg-t-surface text-xs text-t-muted sm:block">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
        <p className="font-medium">Ethiopian commodity marketplace</p>
        <nav className="flex items-center gap-4" aria-label="Utility">
          <a href="/#how-it-works" className="font-semibold text-t-ink/70 hover:text-t-primary">
            Help
          </a>
          <Link to="/news" className="font-semibold text-t-ink/70 hover:text-t-primary">
            News
          </Link>
          <button
            type="button"
            onClick={() => openPostListing("sell")}
            className="font-semibold text-t-ink/70 hover:text-t-primary"
          >
            Sell on Ankuaru
          </button>
          <SignInLink className="font-semibold text-t-ink/70 hover:text-t-primary">
            Sign in
          </SignInLink>
          <span className="text-t-ink/40" aria-hidden>
            EN · ETB
          </span>
        </nav>
      </div>
    </div>
  );
}
