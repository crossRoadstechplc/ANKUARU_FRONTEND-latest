import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";

import {
  analyticsAvailable,
  analyticsConsent,
  hasAnalyticsChoice,
  isExcludedPath,
  setAnalyticsConsent,
  type ConsentChoice,
} from "@/shared/lib/analytics";
import { useConsentPrompt } from "@/shared/lib/consent-prompt";

/**
 * Asks visitors whether ANKUARU may use Google Analytics. Nothing is loaded until
 * they accept; their choice is remembered in this browser (see `setAnalyticsConsent`),
 * and the rest of the site works the same either way.
 */
export function AnalyticsConsentBanner() {
  const { available, open } = useConsentPrompt();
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
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 px-4 md:bottom-4"
    >
      <div className="theme-digital mx-auto flex max-w-3xl flex-col gap-3 rounded-2xl border border-t-border bg-t-surface/95 p-4 text-t-ink shadow-lg backdrop-blur sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1 text-xs leading-relaxed text-t-muted">
          <p className="text-sm font-semibold text-t-ink">Help us improve ANKUARU</p>
          <p className="mt-1">
            With your permission we use Google Analytics cookies to see how the site is used. We
            never share your phone number, PIN, documents or messages. You can change this any time
            under &ldquo;Cookie settings&rdquo; in the footer.
            {current && (
              <span className="mt-1 block font-medium text-t-ink">
                Currently: analytics {current === "granted" ? "allowed" : "declined"}.
              </span>
            )}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => choose("denied")}
            className="ank-btn inline-flex min-h-9 flex-1 items-center justify-center rounded-xl border border-t-border bg-t-surface px-4 text-xs font-semibold text-t-ink hover:bg-t-bg sm:flex-none"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => choose("granted")}
            className="ank-btn inline-flex min-h-9 flex-1 items-center justify-center rounded-xl bg-t-primary px-4 text-xs font-semibold text-white sm:flex-none"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
