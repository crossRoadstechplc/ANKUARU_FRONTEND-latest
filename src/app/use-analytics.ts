import { useRouter, type AnyRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { isStaffRole } from "@/features/admin/lib/roles";
import { useSession } from "@/features/auth/hooks/use-session";
import { identifyAnalyticsUser, trackPageView } from "@/shared/lib/analytics";

/** The <title> the matched routes set: the deepest route's wins, as in the document head. */
function routeTitle(router: AnyRouter): string {
  let title = "";
  for (const match of router.state.matches) {
    const meta: unknown = (match as { meta?: unknown }).meta;
    if (!Array.isArray(meta)) continue;
    for (const tag of meta as unknown[]) {
      const value = (tag as { title?: unknown } | null)?.title;
      if (typeof value === "string" && value) title = value;
    }
  }
  return title || document.title;
}

/**
 * Connects analytics to the app: one page view per page actually opened, and the
 * signed-in account's role. Waits until the session has been read, so a staff
 * account is excluded (and a trader recognised) from the very first page view.
 */
export function useAnalytics() {
  const router = useRouter();
  const { status, user } = useSession();
  const sessionKnown = status !== "unknown";

  useEffect(() => {
    if (!sessionKnown) return;
    identifyAnalyticsUser(
      user
        ? {
            staff: isStaffRole(user.account_role),
            trader_role: user.role,
            verification_tier: user.verification_tier,
          }
        : null,
    );
  }, [sessionKnown, user]);

  useEffect(() => {
    if (!sessionKnown) return;
    const report = () => trackPageView(router.state.location.pathname, routeTitle(router));
    // The server-rendered first page emits no router event once hydrated: count it here,
    // unless a client-side load is still running (then its onResolved reports it).
    if (router.state.status === "idle") report();
    // Path changes only: trackPageView ignores query-only changes such as filters and
    // paging, and a path it has just counted, so listening to both events cannot double up.
    const stopResolved = router.subscribe("onResolved", report);
    const stopRendered = router.subscribe("onRendered", report);
    return () => {
      stopResolved();
      stopRendered();
    };
  }, [router, sessionKnown]);
}
