import { QueryClientProvider } from "@tanstack/react-query";
import { getRouteApi, Outlet } from "@tanstack/react-router";
import { useEffect } from "react";

import { refreshAccount } from "@/features/auth/api/auth.api";
import { SignInModal } from "@/features/auth/components/sign-in-modal";
import { useTraderCacheReset } from "@/features/auth/hooks/use-trader-cache-reset";
import { PostListingDialog } from "@/features/marketplace/components/posting-form/post-listing-dialog";
import { AnalyticsConsentBanner } from "@/shared/components/layout/analytics-consent";
import { RouteLoadingModal, usePageLoaderDismiss } from "@/shared/components/layout/page-loader";
import { SampleDataNotice } from "@/shared/components/layout/sample-data-notice";
import { useDocumentLanguage } from "@/shared/i18n/use-language";
import { useTranslatedTitle } from "@/shared/i18n/use-translated-title";
import { clearDemoData } from "@/shared/lib/clear-demo-data";

import { useAnalytics } from "./use-analytics";

const root = getRouteApi("__root__");

/** App-wide providers and effects around every page. */
export function AppRoot() {
  const { queryClient } = root.useRouteContext();
  useEffect(clearDemoData, []);
  // Fade out the first-load logo screen once images and API requests are done.
  usePageLoaderDismiss(queryClient);
  // Check in once per visit: keeps the account current and renews a trader's session,
  // so someone who keeps coming back is not asked for their phone and PIN again.
  useEffect(() => {
    void refreshAccount();
  }, []);
  useTraderCacheReset(queryClient);
  // <html lang> follows the interface language on every page, admin included.
  useDocumentLanguage();
  useTranslatedTitle();
  // Page views and the account's role for Google Analytics (off unless configured).
  useAnalytics();

  return (
    <QueryClientProvider client={queryClient}>
      <SampleDataNotice />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      {/* "Post a listing", open to everyone; guests sign in only when they post. */}
      <PostListingDialog />
      {/* A slow page change (still loading after 0.4s) shows the logo loader in a pop-up. */}
      <RouteLoadingModal queryClient={queryClient} />
      {/* Sign-in happens in this modal, over whatever page asked for it. */}
      <SignInModal />
      {/* Asks once whether Google Analytics may run; "Cookie settings" in the footer reopens it. */}
      <AnalyticsConsentBanner />
    </QueryClientProvider>
  );
}
