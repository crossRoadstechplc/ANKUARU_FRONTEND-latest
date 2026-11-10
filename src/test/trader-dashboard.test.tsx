import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ pathname: "/dashboard", navigate: vi.fn() }));

vi.mock("@tanstack/react-router", () => ({
  getRouteApi: () => ({ useSearch: () => ({}) }),
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ location: { pathname: router.pathname, href: router.pathname } }),
  useNavigate: () => router.navigate,
  Link: ({
    children,
    to,
    search: _search,
    ...props
  }: {
    children: ReactNode;
    to: string;
    search?: unknown;
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

import { TraderShell } from "@/features/dashboard/components/shell/trader-shell";
import { MyListingsPage } from "@/features/dashboard/pages/my-listings-page";
import { DashboardOverviewPage } from "@/features/dashboard/pages/overview-page";
import { QueryWrapper, storeSession } from "@/test/query";

const trader = {
  id: "trader-1",
  email: "trader@example.com",
  display_name: "Sidama Union",
  role: "both" as const,
  account_role: "user" as const,
  verified: false,
  status: "Active" as const,
};

const listing = {
  id: "lst_1",
  owner_id: "trader-1",
  reference: "ANK-IOI-2026-1",
  intent: "sell",
  category: "coffee",
  product: "export-coffee",
  quantity: "40 MT",
  price_amount: null,
  price_currency: "USD",
  available_from: null,
  description: null,
  image_url: null,
  region: null,
  grade: null,
  process: null,
  transaction_type: null,
  source: "web",
  source_reference: null,
  status: "Active",
  created_at: "2026-11-01T08:00:00.000Z",
  owner_name: "Sidama Union",
  owner_verified: false,
  views: 10,
  inquiries_count: 1,
};

const inquiry = {
  id: "11111111-1111-1111-1111-111111111111",
  listing_id: "lst_1",
  buyer_id: "buyer-1",
  seller_id: "trader-1",
  message: "Still available?",
  status: "New",
  created_at: "2026-11-02T08:00:00.000Z",
  listing_reference: "ANK-IOI-2026-1",
  listing_product: "export-coffee",
  buyer_name: "Hamburg Roasters",
  seller_name: "Sidama Union",
};

function stubApi({
  listings = [] as { status?: string }[],
  inquiries = [] as { status?: string }[],
} = {}) {
  const fetch = vi.fn(async (url: string) => {
    if (url.includes("/api/my-dashboard"))
      return Response.json({
        days: 30,
        totals: {
          received: inquiries.length,
          previous_received: 0,
          sent: 0,
          previous_sent: 0,
          posted: listings.length,
          previous_posted: 0,
          active_listings: listings.filter((item) => item.status === "Active").length,
          new_received: inquiries.filter((item) => item.status === "New").length,
        },
        daily: [
          {
            day: "2026-11-02",
            received: inquiries.length,
            sent: 0,
            posted: listings.length,
          },
        ],
      });
    return Response.json(
      url.includes("/api/my-listings") ? listings : url.includes("/api/inquiries") ? inquiries : [],
    );
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Trader workspace", () => {
  it("paginates the trader's IOIs and RFQs table", async () => {
    storeSession("trader-1");
    const listings = Array.from({ length: 12 }, (_, index) => ({
      ...listing,
      id: `lst_${index + 1}`,
      reference: `ANK-IOI-2026-${index + 1}`,
    }));
    stubApi({ listings });
    render(<MyListingsPage />, { wrapper: QueryWrapper });

    expect(await screen.findByRole("button", { name: "ANK-IOI-2026-1" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "ANK-IOI-2026-11" })).not.toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByRole("button", { name: "ANK-IOI-2026-11" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "ANK-IOI-2026-1" })).not.toBeInTheDocument();
    expect(screen.getByText("Page 2 of 2")).toBeVisible();
  });

  it("sends both listing creation links to the standalone page", async () => {
    storeSession("trader-1");
    stubApi();
    render(<MyListingsPage />, { wrapper: QueryWrapper });

    expect(await screen.findByRole("link", { name: "New listing" })).toHaveAttribute(
      "href",
      "/dashboard/post-listing",
    );
    expect(await screen.findByRole("link", { name: "Post a listing" })).toHaveAttribute(
      "href",
      "/dashboard/post-listing",
    );
  });

  it("groups the sections, marks the page and searches the market", async () => {
    storeSession("trader-1");
    stubApi({ inquiries: [inquiry] });
    router.pathname = "/dashboard/inquiries";
    render(
      <TraderShell user={trader} onSignOut={vi.fn()}>
        <p>Page</p>
      </TraderShell>,
      { wrapper: QueryWrapper },
    );
    const nav = screen.getByRole("navigation", { name: "Dashboard" });
    expect(within(nav).getByText("Trading")).toBeVisible();
    expect(within(nav).getByText("Account")).toBeVisible();
    expect(within(nav).getByRole("link", { name: "Inquiries" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    // The top bar holds search and account controls; the page names itself.
    expect(screen.getByRole("banner")).toContainElement(
      screen.getByRole("searchbox", { name: "Search" }),
    );
    expect(
      await screen.findByRole("button", { name: "Notifications, 1 new inquiries" }),
    ).toBeVisible();

    fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), {
      target: { value: " guji " },
    });
    fireEvent.submit(screen.getByRole("search"));
    expect(router.navigate).toHaveBeenCalledWith({ to: "/explore/offers", search: { q: "guji" } });
  });
});

describe("Trader overview", () => {
  it("shows a new trader the dashboard without the onboarding card", async () => {
    storeSession("trader-1");
    stubApi();
    render(<DashboardOverviewPage />, { wrapper: QueryWrapper });
    expect(await screen.findByRole("heading", { name: "Your listings" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Get started" })).not.toBeInTheDocument();
    expect(await screen.findByText("You haven't posted a listing yet")).toBeVisible();
    expect(screen.getByRole("link", { name: "Post a listing" })).toHaveAttribute(
      "href",
      "/dashboard/post-listing",
    );
  });

  it("shows live numbers, listings and inquiries for an active trader", async () => {
    storeSession("trader-1");
    const fetch = stubApi({ listings: [listing], inquiries: [inquiry] });
    render(<DashboardOverviewPage />, { wrapper: QueryWrapper });
    expect(await screen.findByRole("link", { name: "Reply to 1 new inquiry" })).toHaveAttribute(
      "href",
      "/dashboard/inquiries",
    );
    expect(await screen.findByText("IOIs & RFQs posted · last 30 days")).toBeVisible();
    expect(screen.getByRole("link", { name: /1 total · 1 active now/ })).toHaveAttribute(
      "href",
      "/dashboard/iois",
    );
    expect(screen.getAllByText("ANK-IOI-2026-1").length).toBeGreaterThan(0);
    expect(screen.getByText("From Hamburg Roasters")).toBeVisible();
    expect(fetch.mock.calls.some(([url]) => url.includes("/api/my-dashboard?days=30"))).toBe(true);
    expect(screen.queryByRole("heading", { name: "Get started" })).not.toBeInTheDocument();
  });
});
