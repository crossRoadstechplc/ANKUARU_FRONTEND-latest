import { openPostListing } from "@/features/marketplace/stores/post-listing-modal-store";
import { SignInLink } from "@/features/auth/components/sign-in-link";
import { Link } from "@tanstack/react-router";
import { useLanguage } from "@/shared/i18n/use-language";

/** Thin top bar — Ashewa-style secondary links above primary chrome. */
export function UtilityStrip() {
  const { t } = useLanguage();
  return (
    <div className="hidden border-b border-t-border/60 bg-t-surface text-xs text-t-muted sm:block">
      <div className="page-container flex items-center justify-between gap-4 py-2">
        <p className="font-medium">{t("utility.tagline")}</p>
        <nav className="flex items-center gap-4" aria-label={t("utility.label")}>
          <a href="/#how-it-works" className="font-semibold text-t-ink/70 hover:text-t-primary">
            {t("utility.help")}
          </a>
          <Link to="/news" className="font-semibold text-t-ink/70 hover:text-t-primary">
            {t("nav.news")}
          </Link>
          <button
            type="button"
            onClick={() => openPostListing("sell")}
            className="font-semibold text-t-ink/70 hover:text-t-primary"
          >
            {t("utility.sell")}
          </button>
          <SignInLink className="font-semibold text-t-ink/70 hover:text-t-primary">
            {t("header.signIn")}
          </SignInLink>
          <span className="text-t-ink/40" aria-hidden>
            {t("utility.localeTag")}
          </span>
        </nav>
      </div>
    </div>
  );
}
