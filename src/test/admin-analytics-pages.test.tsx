import { cleanup, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ location: { pathname: "/admin/analytics" } }),
  Link: ({ children, to, ...props }: { children: ReactNode; to: string }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

import type { NewsStatistics } from "@/features/admin/api/content.api";
import { CommodityAnalyticsPage } from "@/features/admin/pages/analytics/commodity-analytics-page";
import { OverallAnalyticsPage } from "@/features/admin/pages/analytics/overall-analytics-page";
import { UsersNewsAnalyticsPage } from "@/features/admin/pages/analytics/users-news-analytics-page";
import { analyticsFixture, trendsFixture } from "@/test/fixtures/admin-analytics";
import { QueryWrapper, storeSession } from "@/test/query";

const postId = "73eb19da-84f4-4c62-9e03-274d5e972a4b";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function installAnalyticsApi() {
  storeSession("admin");
  const news: NewsStatistics = {
    days: 30,
    totals: { views: 26, readers: 18, shares: 4 },
    posts: [
      {
        id: postId,
        title: "Coffee market update",
        category: "Market",
        published_at: "2026-11-08T00:00:00.000Z",
        views: 26,
        readers: 18,
        shares: 4,
        avg_read_seconds: 45,
      },
    ],
    daily: [{ day: "2026-11-08", views: 3, readers: 2 }],
  };
  const fetch = vi.fn(async (input: string | URL | Request) => {
    const url = new URL(String(input), "http://localhost");
    if (url.pathname === "/api/admin/analytics") return Response.json(analyticsFixture());
    if (url.pathname === "/api/admin/trends") {
      const trends = trendsFixture();
      trends.weekly[0]!.avg_sell_price = 5.33;
      trends.products[0]!.category = "coffee";
      trends.reference_prices = [
        {
          category: "coffee",
          product: "crop",
          price: 600,
          currency: "ETB",
          market: "Addis Ababa",
          date: "2026-11-08",
        },
      ];
      return Response.json(trends);
    }
    if (url.pathname === "/api/admin/analytics/users")
      return Response.json({
        days: 30,
        totals: { joined: 9, previous_joined: 4, verified: 3, previous_verified: 1 },
        weekly: [{ week: "2026-11-02", buyers: 2, sellers: 1, traders: 3, approved: 2 }],
      });
    if (url.pathname === "/api/admin/analytics/news") {
      const result = structuredClone(news);
      if (url.searchParams.has("post_id")) {
        result.daily = [{ day: "2026-11-08", views: 3, readers: 2 }];
      }
      return Response.json(result);
    }
    return Response.json([]);
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

describe("Analytics pages use backend data", () => {
  it("renders market overview aggregates from analytics and trends", async () => {
    installAnalyticsApi();
    render(<OverallAnalyticsPage />, { wrapper: QueryWrapper });

    const figures = await screen.findByRole("region", { name: "Headline figures" });
    expect(within(figures).getByText("14")).toBeVisible();
    expect(within(figures).getByText("7")).toBeVisible();
    expect(screen.getByText("Backend crop")).toBeVisible();
    expect(screen.getByText("Busiest regions")).toBeVisible();
    expect(screen.queryByText("Demo data")).not.toBeInTheDocument();
  });

  it("uses commodity backend prices with their recorded currencies", async () => {
    const fetch = installAnalyticsApi();
    render(<CommodityAnalyticsPage section="coffee" />, { wrapper: QueryWrapper });

    expect(await screen.findByText("Backend crop")).toBeVisible();
    expect(screen.getByText("5.33 USD")).toBeVisible();
    expect(screen.getByText(/600 ETB/)).toBeVisible();
    expect(
      fetch.mock.calls.some(
        ([input]) =>
          new URL(String(input), "http://localhost").searchParams.get("category") === "coffee",
      ),
    ).toBe(true);
    expect(screen.queryByText(/converted at/i)).not.toBeInTheDocument();
  });

  it("renders signup, approval and selected-post readership analytics", async () => {
    const fetch = installAnalyticsApi();
    render(<UsersNewsAnalyticsPage />, { wrapper: QueryWrapper });

    const figures = await screen.findByRole("region", { name: "Headline figures" });
    expect(within(figures).getByText("9")).toBeVisible();
    expect(screen.getByText("Verifications approved per week")).toBeVisible();
    expect(screen.getByText("Coffee market update")).toBeVisible();
    expect(await screen.findByText("Daily readership")).toBeVisible();
    expect(
      fetch.mock.calls.some(([input]) => {
        const url = new URL(String(input), "http://localhost");
        return (
          url.pathname === "/api/admin/analytics/news" && url.searchParams.get("post_id") === postId
        );
      }),
    ).toBe(true);
  });
});
