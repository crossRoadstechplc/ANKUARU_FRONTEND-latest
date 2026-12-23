import { useRouterState } from "@tanstack/react-router";
import { Cookie } from "lucide-react";
import { useEffect } from "react";

import {
  analyticsAvailable,
  analyticsConsent,
  hasAnalyticsChoice,
  isExcludedPath,
  setAnalyticsConsent,
  type ConsentChoice,
} from "@/shared/lib/analytics";
import { useLanguage } from "@/shared/i18n/use-language";
import { useConsentPrompt } from "@/shared/lib/consent-prompt";

/**
 * Asks visitors whether ANKUARU may use Google Analytics. Nothing is loaded until
 * they accept; their choice is remembered in this browser (see `setAnalyticsConsent`),
 * and the rest of the site works the same either way.
 */
export function AnalyticsConsentBanner() {
  const { available, open } = useConsentPrompt();
  const { t } = useLanguage();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  // Browser only, after hydration: the server never knows the visitor's choice.
  useEffect(() => {
    const ready = analyticsAvailable();
    useConsentPrompt.setState({ available: ready, open: ready && !hasAnalyticsChoice() });
  }, []);

  // Staff tools and design pages are never measured, so there is nothing to ask there.
  if (!available || !open || isExcludedPath(pathname)) return null;

  const choose = (choice: ConsentChoice) => {
    setAnalyticsConsent(choice);
    useConsentPrompt.setState({ open: false });
  };
  const current = hasAnalyticsChoice() ? analyticsConsent() : null;

  return (
    <div
      role="region"
      aria-label={t("consent.region")}
      className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 px-4 animate-in fade-in slide-in-from-bottom-4 duration-300 md:bottom-6"
    >
      <div className="theme-digital mx-auto flex w-full max-w-4xl flex-col gap-4 rounded-2xl border border-t-border/80 bg-t-surface p-4 text-t-ink shadow-[0_18px_44px_-18px_rgba(15,23,42,0.35)] sm:p-5 md:flex-row md:items-center md:gap-6 md:px-6">
        <div className="flex min-w-0 flex-1 gap-3.5">
          <span
            aria-hidden
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-t-primary/10 text-t-primary"
          >
            <Cookie className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[15px] font-bold leading-snug text-t-ink">
              {t("consent.title")}
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-t-muted">{t("consent.text")}</p>
            {current && (
              <p className="mt-2 text-[13px] font-medium text-t-ink">
                {t(
                  current === "granted" ? "consent.currentlyAllowed" : "consent.currentlyDeclined",
                )}
              </p>
            )}
          </div>
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2.5 md:flex">
          <button
            type="button"
            onClick={() => choose("denied")}
            className="ank-btn inline-flex min-h-11 items-center justify-center rounded-full border border-t-border bg-t-surface px-6 text-sm font-semibold text-t-ink transition-colors hover:bg-t-bg"
          >
            {t("consent.decline")}
          </button>
          <button
            type="button"
            onClick={() => choose("granted")}
            className="ank-btn inline-flex min-h-11 items-center justify-center rounded-full bg-t-primary px-6 text-sm font-semibold text-white"
          >
            {t("consent.accept")}
          </button>
        </div>
      </div>
    </div>
  );
}
