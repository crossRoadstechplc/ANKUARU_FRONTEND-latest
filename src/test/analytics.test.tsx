import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAnalytics } from "@/app/use-analytics";
import { openSignIn, useSignInModal } from "@/features/auth/stores/sign-in-modal-store";
import type { ListingRecord } from "@/features/marketplace/api/marketplace.api";
import * as marketplaceApi from "@/features/marketplace/api/marketplace.api";
import { InquiryDialog } from "@/features/marketplace/components/offer-detail/inquiry-dialog";
import { reportListingsSaved } from "@/features/marketplace/lib/listing-analytics";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { ApiRequestError } from "@/shared/api/client";
import { AnalyticsConsentBanner } from "@/shared/components/layout/analytics-consent";
import { SiteFooter } from "@/shared/components/layout/site-footer";
import {
  analyticsAvailable,
  contentGroup,
  hasAnalyticsChoice,
  hostnameOf,
  identifyAnalyticsUser,
  isExcludedPath,
  resetAnalyticsForTests,
  sanitizePageUrl,
  sanitizeReferrer,
  setAnalyticsConsent,
  token,
  track,
  trackOncePerPage,
  trackPageView,
} from "@/shared/lib/analytics";
import { useConsentPrompt } from "@/shared/lib/consent-prompt";

import { QueryWrapper } from "./query";

type Command = unknown[];
type TestWindow = Window & { dataLayer?: IArguments[]; gtag?: unknown };

const testWindow = window as TestWindow;
const commands = (): Command[] => (testWindow.dataLayer ?? []).map((entry) => Array.from(entry));
const events = (name?: string) =>
  commands().filter((command) => command[0] === "event" && (!name || command[1] === name));
const eventParams = (name: string) =>
  events(name).map((command) => command[2] as Record<string, unknown>);
const gtagScripts = () => document.head.querySelectorAll('script[src*="googletagmanager.com"]');

function enable({ consent = "granted" }: { consent?: "granted" | "denied" } = {}) {
  vi.stubEnv("VITE_GA_MEASUREMENT_ID", "G-TEST123");
  vi.stubEnv("VITE_GA_CONSENT_DEFAULT", consent);
}

function goTo(path: string) {
  window.history.replaceState({}, "", path);
}

beforeEach(() => {
  resetAnalyticsForTests();
  delete testWindow.dataLayer;
  delete testWindow.gtag;
  gtagScripts().forEach((script) => script.remove());
  // Independent of any local .env files: each test turns on what it needs.
  vi.stubEnv("VITE_GA_MEASUREMENT_ID", "");
  vi.stubEnv("VITE_GA_CONSENT_DEFAULT", "");
  vi.stubEnv("VITE_GA_DEBUG", "false");
  vi.stubEnv("VITE_GA_HOSTNAMES", "");
  goTo("/");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  useSignInModal.setState({ open: false, next: null });
  useConsentPrompt.setState({ available: false, open: false });
  document.cookie = "_ga=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
});

describe("analytics switches", () => {
  it("does nothing at all without a measurement ID", () => {
    vi.stubEnv("VITE_GA_MEASUREMENT_ID", "");
    vi.stubEnv("VITE_GA_CONSENT_DEFAULT", "granted");
    trackPageView("/", "Home");
    track("kyc_submitted", { verification_type: "individual" });

    expect(testWindow.dataLayer).toBeUndefined();
    expect(gtagScripts()).toHaveLength(0);
  });

  it("does not load gtag.js until analytics consent is given, then counts the current page", () => {
    enable({ consent: "denied" });
    goTo("/news");
    trackPageView("/news", "News");
    track("filter_listings", {
      listing_intent: "all",
      item_category: "coffee",
      product: "all",
      region: "all",
      verified_only: false,
    });

    expect(gtagScripts()).toHaveLength(0);
    expect(testWindow.dataLayer).toBeUndefined();

    setAnalyticsConsent("granted");

    expect(gtagScripts()).toHaveLength(1);
    expect(eventParams("page_view")).toHaveLength(1);
    expect(eventParams("page_view")[0]).toMatchObject({
      page_title: "News",
      content_group: "news",
    });
  });

  it("stops sending as soon as consent is withdrawn", () => {
    enable();
    trackPageView("/", "Home");
    setAnalyticsConsent("denied");
    trackPageView("/news", "News");

    expect(events("page_view")).toHaveLength(1);
    expect(commands()).toContainEqual(["consent", "update", { analytics_storage: "denied" }]);
  });

  it("switches off gtag.js and removes its cookies when consent is withdrawn", () => {
    enable();
    trackPageView("/", "Home");
    document.cookie = "_ga=GA1.1.123.456; path=/";
    document.cookie = "_ga_TEST123=GS1.1.789; path=/";
    const before = commands().length;

    setAnalyticsConsent("denied");
    track("kyc_submitted", { verification_type: "individual" });

    const flags = window as unknown as Record<string, unknown>;
    expect(flags["ga-disable-G-TEST123"]).toBe(true);
    expect(document.cookie).not.toMatch(/_ga/);
    expect(commands().slice(before)).toEqual([
      ["consent", "update", { analytics_storage: "denied" }],
    ]);

    setAnalyticsConsent("granted");
    expect(flags["ga-disable-G-TEST123"]).toBe(false);
  });

  it("knows whether the visitor has chosen and whether analytics runs here", () => {
    expect(analyticsAvailable()).toBe(false);
    enable({ consent: "denied" });
    expect(analyticsAvailable()).toBe(true);
    expect(hasAnalyticsChoice()).toBe(false);
    setAnalyticsConsent("denied");
    expect(hasAnalyticsChoice()).toBe(true);
  });

  it("only measures the hostnames it is configured for", () => {
    enable();
    vi.stubEnv("VITE_GA_HOSTNAMES", "ankuaru.com,www.ankuaru.com");
    trackPageView("/", "Home");

    expect(testWindow.dataLayer).toBeUndefined();
  });

  it("accepts hostnames written as full URLs", () => {
    expect(hostnameOf("https://ankuaru-frontend.vercel.app")).toBe("ankuaru-frontend.vercel.app");
    expect(hostnameOf(" https://Ankuaru-Frontend.vercel.app/ ")).toBe(
      "ankuaru-frontend.vercel.app",
    );
    expect(hostnameOf("ankuaru-frontend.vercel.app:443")).toBe("ankuaru-frontend.vercel.app");
    expect(hostnameOf("")).toBe("");

    enable();
    // jsdom serves the page from http://localhost:3000.
    vi.stubEnv("VITE_GA_HOSTNAMES", "https://ankuaru-frontend.vercel.app, http://localhost:3000/");
    trackPageView("/", "Home");

    expect(events("page_view")).toHaveLength(1);
  });

  describe("in a production build", () => {
    beforeEach(() => {
      vi.stubEnv("DEV", false);
      vi.stubEnv("PROD", true);
      vi.stubEnv("VITE_GA_DEBUG", "");
    });

    it("reports nowhere without a hostname list", () => {
      enable();
      trackPageView("/", "Home");

      expect(testWindow.dataLayer).toBeUndefined();
    });

    it("ignores localhost and preview URLs when only production is listed", () => {
      enable();
      vi.stubEnv("VITE_GA_HOSTNAMES", "ankuaru-frontend.vercel.app");
      trackPageView("/", "Home");
      track("kyc_submitted", { verification_type: "individual" });

      expect(testWindow.dataLayer).toBeUndefined();
      expect(gtagScripts()).toHaveLength(0);
    });

    it("leaves debug mode and console logging off unless asked for", () => {
      enable();
      vi.stubEnv("VITE_GA_HOSTNAMES", "localhost");
      const log = vi.spyOn(console, "info");
      trackPageView("/", "Home");

      const config = commands().find((command) => command[0] === "config");
      expect(config?.[2]).not.toHaveProperty("debug_mode");
      expect(log).not.toHaveBeenCalled();
    });
  });

  it("loads gtag.js once, with advertising features off and no automatic page view", () => {
    enable();
    trackPageView("/", "Home");
    trackPageView("/news", "News");
    track("kyc_submitted", { verification_type: "business" });

    expect(gtagScripts()).toHaveLength(1);
    expect(gtagScripts()[0]?.getAttribute("src")).toContain("id=G-TEST123");
    const config = commands().filter((command) => command[0] === "config");
    expect(config).toHaveLength(1);
    expect(config[0]?.[2]).toEqual({
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    expect(commands()).toContainEqual([
      "consent",
      "default",
      {
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
        analytics_storage: "granted",
      },
    ]);
  });

  it("marks test traffic with debug_mode only when asked to", () => {
    enable();
    vi.stubEnv("VITE_GA_DEBUG", "true");
    vi.spyOn(console, "info").mockImplementation(() => {});
    trackPageView("/", "Home");

    const config = commands().find((command) => command[0] === "config");
    expect(config?.[2]).toMatchObject({ debug_mode: true });
  });

  it("never throws, even when gtag itself fails", () => {
    enable();
    trackPageView("/", "Home");
    testWindow.gtag = () => {
      throw new Error("blocked");
    };

    expect(() => {
      trackPageView("/news", "News");
      track("kyc_submitted", { verification_type: "individual" });
    }).not.toThrow();
  });
});

describe("excluded activity", () => {
  it.each(["/admin", "/admin/users/123", "/themes", "/trade"])("never measures %s", (path) => {
    enable();
    goTo(path);
    trackPageView(path, "Admin");
    track("kyc_submitted", { verification_type: "individual" });

    expect(isExcludedPath(path)).toBe(true);
    expect(testWindow.dataLayer).toBeUndefined();
  });

  it("does not treat lookalike paths as excluded", () => {
    expect(isExcludedPath("/administration")).toBe(false);
    expect(isExcludedPath("/traders")).toBe(false);
  });

  it("never measures a signed-in staff account, on any page", () => {
    enable();
    identifyAnalyticsUser({ staff: true, trader_role: "both", verification_tier: "business" });
    trackPageView("/", "Home");
    track("kyc_submitted", { verification_type: "individual" });

    expect(testWindow.dataLayer).toBeUndefined();
  });

  it("describes traders by role and tier only", () => {
    enable();
    identifyAnalyticsUser({ staff: false, trader_role: "seller", verification_tier: "individual" });
    trackPageView("/", "Home");

    expect(commands()).toContainEqual([
      "set",
      "user_properties",
      { user_type: "trader", trader_role: "seller", verification_tier: "individual" },
    ]);
  });
});

describe("page views", () => {
  it("counts a path once, however its query string changes", () => {
    enable();
    goTo("/explore/offers");
    trackPageView("/explore/offers", "Explore");
    goTo("/explore/offers?category=coffee&page=2&sort=price-asc");
    trackPageView("/explore/offers", "Explore");
    trackPageView("/explore/offers/", "Explore");

    expect(events("page_view")).toHaveLength(1);
  });

  it("reports sanitised URLs and the previous page as the referrer", () => {
    enable();
    goTo("/explore/offers?utm_source=telegram&utm_medium=social&q=0911223344&next=/dashboard");
    trackPageView("/explore/offers", "Explore");
    goTo("/explore/offers/lst_1?ref=abc#photos");
    trackPageView("/explore/offers/lst_1", "Export Coffee");

    const [first, second] = eventParams("page_view");
    expect(first?.["page_location"]).toBe(
      "http://localhost:3000/explore/offers?utm_source=telegram&utm_medium=social",
    );
    expect(second).toMatchObject({
      // Listing titles can be free text typed by traders: never reported.
      page_title: "Listing",
      page_location: "http://localhost:3000/explore/offers/lst_1",
      page_referrer: "http://localhost:3000/explore/offers?utm_source=telegram&utm_medium=social",
      content_group: "listing_detail",
    });
  });
});

describe("sanitising", () => {
  it("keeps attribution and plain marketplace keys, and drops everything else", () => {
    expect(
      sanitizePageUrl(
        "https://ankuaru.com/explore/offers?utm_campaign=coffee_week&intent=sell&category=coffee&q=Abebe&phone=0911&next=%2Fdashboard#x",
      ),
    ).toBe(
      "https://ankuaru.com/explore/offers?utm_campaign=coffee_week&intent=sell&category=coffee",
    );
    expect(sanitizePageUrl("https://ankuaru.com/explore/offers?category=Abebe Kebede")).toBe(
      "https://ankuaru.com/explore/offers",
    );
    expect(sanitizePageUrl("https://ankuaru.com/login?next=%2Fdashboard%2Finquiries")).toBe(
      "https://ankuaru.com/login",
    );
  });

  it("cuts referrers down to their origin and path", () => {
    expect(sanitizeReferrer("https://t.me/ankuaru_channel?start=abc", "https://ankuaru.com")).toBe(
      "https://t.me/ankuaru_channel",
    );
    expect(sanitizeReferrer("https://www.google.com/?q=coffee", "https://ankuaru.com")).toBe(
      "https://www.google.com",
    );
    expect(sanitizeReferrer("not a url", "https://ankuaru.com")).toBe("");
  });

  it("reduces values to catalog keys: free text becomes 'other'", () => {
    expect(token("coffee")).toBe("coffee");
    expect(token("Export-Coffee")).toBe("export-coffee");
    expect(token("Abebe's sesame, call 0911223344")).toBe("other");
    expect(token(undefined)).toBe("unknown");
    expect(token("", "all")).toBe("all");
  });

  it("groups pages by type", () => {
    expect(contentGroup("/")).toBe("home");
    expect(contentGroup("/explore/offers")).toBe("marketplace");
    expect(contentGroup("/explore/offers/lst_1")).toBe("listing_detail");
    expect(contentGroup("/forex/CBE")).toBe("forex");
    expect(contentGroup("/dashboard/inquiries/abc")).toBe("dashboard");
    expect(contentGroup("/newsletter")).toBe("other");
  });
});

describe("business events", () => {
  it("sends a once-per-page event only once on the same page", () => {
    enable();
    goTo("/explore/offers/lst_1");
    const params = {
      listing_intent: "sell" as const,
      item_category: "coffee",
      items: [{ item_id: "lst_1" }],
    };
    trackOncePerPage("lst_1", "view_item", params);
    trackOncePerPage("lst_1", "view_item", params);
    goTo("/explore/offers/lst_2");
    trackOncePerPage("lst_1", "view_item", params);

    expect(events("view_item")).toHaveLength(2);
  });

  it("counts a sign-in prompt once while the modal stays open", () => {
    enable();
    openSignIn("gated_page");
    openSignIn("gated_page");

    expect(eventParams("sign_in_prompt")).toEqual([
      expect.objectContaining({ reason: "gated_page" }),
    ]);
  });

  it("separates live, in-review and draft listings", () => {
    enable();
    const listing = (status: string) =>
      ({ intent: "sell", category: "coffee", status }) as ListingRecord;

    reportListingsSaved([listing("Active"), listing("Active")], "posting_form");
    reportListingsSaved([listing("Pending Review")], "my_listings");
    reportListingsSaved([listing("Draft")], "posting_form", true);
    // A draft that stays a draft after "Submit" in My listings is not a submission.
    reportListingsSaved([listing("Draft")], "my_listings");

    expect(eventParams("listing_submitted")).toEqual([
      expect.objectContaining({
        listing_status: "active",
        product_count: 2,
        submission_source: "posting_form",
      }),
      expect.objectContaining({
        listing_status: "pending_review",
        submission_source: "my_listings",
      }),
    ]);
    expect(eventParams("listing_draft_saved")).toEqual([
      expect.objectContaining({ guest_started: true, product_count: 1 }),
    ]);
  });
});

describe("generate_lead", () => {
  const post = {
    id: "lst_1",
    intent: "sell",
    categoryId: "coffee",
    productId: "export-coffee",
    productName: "Export Coffee",
  } as MarketPost;

  function sendInquiry() {
    render(<InquiryDialog post={post} title="Contact seller" open onOpenChange={() => {}} />, {
      wrapper: QueryWrapper,
    });
    fireEvent.click(screen.getByRole("button", { name: "Send inquiry" }));
  }

  it("is not sent when the API refuses the inquiry", async () => {
    enable();
    vi.spyOn(marketplaceApi, "createInquiry").mockRejectedValue(
      new ApiRequestError("Verify first", 403),
    );
    sendInquiry();

    expect(await screen.findByRole("alert")).toHaveTextContent("Verify first");
    expect(events("generate_lead")).toHaveLength(0);
  });

  it("is sent once the API has accepted it, without the message", async () => {
    enable();
    vi.spyOn(marketplaceApi, "createInquiry").mockResolvedValue({
      id: "inq_1",
    } as marketplaceApi.InquiryRecord);
    sendInquiry();

    expect(await screen.findByText("Inquiry sent")).toBeInTheDocument();
    expect(eventParams("generate_lead")).toEqual([
      expect.objectContaining({ listing_intent: "sell", item_category: "coffee" }),
    ]);
    expect(JSON.stringify(commands())).not.toContain("interested in your");
  });
});

describe("useAnalytics with the router", () => {
  function renderApp() {
    const rootRoute = createRootRoute({
      component: function Root() {
        useAnalytics();
        return <Outlet />;
      },
    });
    const home = createRoute({ getParentRoute: () => rootRoute, path: "/", component: () => null });
    const explore = createRoute({
      getParentRoute: () => rootRoute,
      path: "/explore/offers",
      validateSearch: (search: Record<string, unknown>) => ({
        category: typeof search["category"] === "string" ? search["category"] : undefined,
        page: typeof search["page"] === "number" ? search["page"] : undefined,
      }),
      head: () => ({ meta: [{ title: "Explore — ANKUARU" }] }),
      component: () => null,
    });
    const admin = createRoute({
      getParentRoute: () => rootRoute,
      path: "/admin",
      component: () => null,
    });
    const router = createRouter({
      routeTree: rootRoute.addChildren([home, explore, admin]),
      history: createMemoryHistory({ initialEntries: ["/"] }),
    });
    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    );
    return router;
  }

  // The memory router does not move jsdom's address bar; keep it in step for the sanitiser.
  async function navigate(router: ReturnType<typeof renderApp>, href: string) {
    goTo(href);
    await act(() => router.navigate({ href }));
  }

  it("sends one page view per page opened, not per filter, page or repeat", async () => {
    enable();
    const router = renderApp();
    await waitFor(() => expect(events("page_view")).toHaveLength(1));

    await navigate(router, "/explore/offers");
    await waitFor(() => expect(events("page_view")).toHaveLength(2));
    await navigate(router, "/explore/offers?category=coffee");
    await navigate(router, "/explore/offers?category=coffee&page=2");
    await navigate(router, "/explore/offers?category=sesame");
    await navigate(router, "/");
    await waitFor(() => expect(events("page_view")).toHaveLength(3));

    expect(gtagScripts()).toHaveLength(1);
    expect(eventParams("page_view")[1]).toMatchObject({
      page_title: "Explore — ANKUARU",
      content_group: "marketplace",
    });
  });

  it("does not count admin pages", async () => {
    enable();
    const router = renderApp();
    await waitFor(() => expect(events("page_view")).toHaveLength(1));

    await navigate(router, "/admin");
    await act(async () => {});

    expect(events("page_view")).toHaveLength(1);
  });
});

describe("analytics consent banner", () => {
  function renderSite(path = "/") {
    const rootRoute = createRootRoute({
      component: function Root() {
        useAnalytics();
        return (
          <>
            <Outlet />
            <AnalyticsConsentBanner />
          </>
        );
      },
    });
    const home = createRoute({ getParentRoute: () => rootRoute, path: "/", component: SiteFooter });
    const news = createRoute({
      getParentRoute: () => rootRoute,
      path: "/news",
      component: SiteFooter,
    });
    const admin = createRoute({
      getParentRoute: () => rootRoute,
      path: "/admin",
      component: () => null,
    });
    const router = createRouter({
      routeTree: rootRoute.addChildren([home, news, admin]),
      history: createMemoryHistory({ initialEntries: [path] }),
    });
    goTo(path);
    return { router, ...render(<RouterProvider router={router} />) };
  }

  /** A new page load: the module and the banner start over; localStorage and env stay. */
  function refresh() {
    resetAnalyticsForTests();
    delete testWindow.dataLayer;
    delete testWindow.gtag;
    gtagScripts().forEach((script) => script.remove());
    useConsentPrompt.setState({ available: false, open: false });
  }

  const banner = () => screen.queryByRole("region", { name: "Cookie consent" });

  it("asks first, loads nothing until Accept, and remembers the choice after a refresh", async () => {
    enable({ consent: "denied" });
    const { unmount } = renderSite();

    expect(await screen.findByRole("region", { name: "Cookie consent" })).toBeTruthy();
    expect(gtagScripts()).toHaveLength(0);
    expect(testWindow.dataLayer).toBeUndefined();

    fireEvent.click(screen.getByRole("button", { name: "Accept" }));

    expect(localStorage.getItem("ankuaru-analytics-consent")).toBe("granted");
    expect(banner()).toBeNull();
    expect(gtagScripts()).toHaveLength(1);
    await waitFor(() => expect(events("page_view")).toHaveLength(1));

    unmount();
    refresh();
    renderSite();
    await waitFor(() => expect(events("page_view")).toHaveLength(1));
    expect(banner()).toBeNull();
  });

  it("keeps analytics off after Decline, also after a refresh", async () => {
    enable({ consent: "denied" });
    const { unmount } = renderSite();
    fireEvent.click(await screen.findByRole("button", { name: "Decline" }));

    expect(localStorage.getItem("ankuaru-analytics-consent")).toBe("denied");
    expect(banner()).toBeNull();

    unmount();
    refresh();
    renderSite();
    await screen.findByRole("button", { name: "Cookie settings" });

    expect(banner()).toBeNull();
    expect(gtagScripts()).toHaveLength(0);
    expect(testWindow.dataLayer).toBeUndefined();
  });

  it("lets visitors withdraw from the footer, which stops further collection", async () => {
    enable({ consent: "denied" });
    localStorage.setItem("ankuaru-analytics-consent", "granted");
    const { router } = renderSite();
    await waitFor(() => expect(events("page_view")).toHaveLength(1));
    expect(banner()).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Cookie settings" }));
    expect(screen.getByText("Currently: analytics allowed.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Decline" }));

    expect(localStorage.getItem("ankuaru-analytics-consent")).toBe("denied");
    const before = commands().length;
    goTo("/news");
    await act(() => router.navigate({ to: "/news" }));
    track("kyc_submitted", { verification_type: "individual" });

    expect(await screen.findByRole("button", { name: "Cookie settings" })).toBeTruthy();
    expect(commands()).toHaveLength(before);
    expect(events("page_view")).toHaveLength(1);
  });

  it("does not ask, or offer settings, where analytics does not run", async () => {
    renderSite();
    await act(async () => {});

    expect(banner()).toBeNull();
    expect(screen.queryByRole("button", { name: "Cookie settings" })).toBeNull();
  });

  it("does not ask on staff pages", async () => {
    enable({ consent: "denied" });
    renderSite("/admin");
    await act(async () => {});

    expect(banner()).toBeNull();
  });
});
