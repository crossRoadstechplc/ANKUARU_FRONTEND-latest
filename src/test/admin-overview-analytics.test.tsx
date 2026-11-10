import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ location: { pathname: "/admin" } }),
  Link: ({ children, to, ...props }: { children: ReactNode; to: string }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

import type { Period } from "@/features/admin/api/insights.api";
import { AdminOverviewPage } from "@/features/admin/pages/admin-overview-page";
import { analyticsFixture, trendsFixture } from "@/test/fixtures/admin-analytics";
import { QueryWrapper, storeSession } from "@/test/query";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function setup({ moderator = false, empty = false, fail = "", hold = false } = {}) {
  storeSession("admin");
  let failing = fail;
  let release: (() => void) | undefined;
  const gate = hold
    ? new Promise<void>((resolve) => {
        release = resolve;
      })
    : Promise.resolve();
  const fetch = vi.fn(async (input: string) => {
    const url = new URL(input, "http://localhost");
    const days = Number(url.searchParams.get("days")) as Period;
    if (url.pathname === "/api/admin/access")
      return Response.json({
        id: "admin",
        role: moderator ? "moderator" : "super_admin",
        permissions: moderator
          ? ["console.view", "moderation.manage"]
          : ["console.view", "users.manage"],
      });
    if (url.pathname === "/api/admin/overview") return Response.json({ traders: 27 });
    if (url.pathname === "/api/admin/users") return Response.json({ items: [], nextCursor: null });
    if (url.pathname === "/api/admin/analytics" || url.pathname === "/api/admin/trends") {
      await gate;
      if (url.pathname.endsWith(failing) && failing)
        return Response.json({ message: "Unavailable" }, { status: 500 });
      if (url.pathname.endsWith("analytics")) {
        const result = analyticsFixture(days);
        if (empty) {
          for (const key of Object.keys(result.totals) as (keyof typeof result.totals)[])
            result.totals[key] = 0;
          result.daily = [];
          result.listings_by_category = [];
          result.listings_by_status = [];
        }
        return Response.json(result);
      }
      const result = trendsFixture(days);
      if (empty) {
        result.weekly = [];
        result.products = [];
      }
      return Response.json(result);
    }
    return Response.json([]);
  });
  vi.stubGlobal("fetch", fetch);
  render(<AdminOverviewPage />, { wrapper: QueryWrapper });
  return {
    fetch,
    recover: () => {
      failing = "";
    },
    release: () => release?.(),
  };
}

describe("Overview API analytics", () => {
  it("polls while live and stops when paused", async () => {
    vi.useFakeTimers();
    const { fetch } = setup();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    const count = (endpoint: string) =>
      fetch.mock.calls.filter(([url]) => url.endsWith(`/admin/${endpoint}?days=90`)).length;
    expect(count("analytics")).toBe(1);
    expect(count("trends")).toBe(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(count("analytics")).toBe(2);
    expect(count("trends")).toBe(2);
    fireEvent.click(screen.getByRole("button", { name: "Live" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(count("analytics")).toBe(2);
    expect(count("trends")).toBe(2);
    fireEvent.click(screen.getByRole("button", { name: "Paused" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(count("analytics")).toBe(3);
    expect(count("trends")).toBe(3);
  });

  it("shows backend counts, buy requests, category names, prices and every status", async () => {
    setup();
    const figures = await screen.findByRole("region", { name: "Headline figures" });
    for (const value of ["14", "7", "1,234", "12"])
      expect(within(figures).getByText(value)).toBeVisible();
    expect(within(figures).queryByText("99")).not.toBeInTheDocument();
    expect(screen.getByText("Backend crop")).toBeVisible();
    expect(screen.getByText("Custom crop")).toBeVisible();
    expect(screen.getByText("5.33 USD")).toBeVisible();
    expect(screen.getByText("Closing Soon")).toBeVisible();
    expect(screen.getByText("42")).toBeVisible();
    expect(screen.queryByText("Demo data")).not.toBeInTheDocument();
  });

  it("loads both endpoints for supported periods and refreshes both manually", async () => {
    const { fetch } = setup();
    await screen.findByText("Backend crop");
    const picker = screen.getByRole("group", { name: "Period" });
    expect(within(picker).queryByText("6 months")).not.toBeInTheDocument();
    for (const [label, days] of [
      ["7 days", 7],
      ["30 days", 30],
      ["1 year", 365],
    ] as const) {
      fireEvent.click(within(picker).getByRole("button", { name: label }));
      await waitFor(() => {
        expect(
          fetch.mock.calls.some(([url]) => url.endsWith(`/admin/analytics?days=${days}`)),
        ).toBe(true);
        expect(fetch.mock.calls.some(([url]) => url.endsWith(`/admin/trends?days=${days}`))).toBe(
          true,
        );
      });
      await screen.findByText("Backend crop");
    }
    const count = (endpoint: string) =>
      fetch.mock.calls.filter(([url]) => url.endsWith(`/admin/${endpoint}?days=365`)).length;
    const before = [count("analytics"), count("trends")];
    await waitFor(() => expect(screen.getByRole("button", { name: "Refresh" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    await waitFor(() => {
      expect(count("analytics")).toBe(before[0]! + 1);
      expect(count("trends")).toBe(before[1]! + 1);
    });
  });

  it("shows a loading state until analytics arrive", async () => {
    const { release } = setup({ hold: true });
    expect(await screen.findByRole("status", { name: "Loading analytics" })).toBeVisible();
    expect(screen.queryByRole("region", { name: "Headline figures" })).not.toBeInTheDocument();
    await act(async () => release());
    expect(await screen.findByText("Backend crop")).toBeVisible();
  });

  it.each(["analytics", "trends"])("shows failures from %s and supports retry", async (fail) => {
    const { recover } = setup({ fail });
    expect(await screen.findByRole("region", { name: "Analytics error" })).toBeVisible();
    expect(screen.queryByRole("region", { name: "Headline figures" })).not.toBeInTheDocument();
    recover();
    fireEvent.click(screen.getByRole("button", { name: "Retry analytics" }));
    expect(await screen.findByText("Backend crop")).toBeVisible();
  });

  it("renders zero counts and empty states without demo fallback", async () => {
    setup({ empty: true });
    const figures = await screen.findByRole("region", { name: "Headline figures" });
    expect(within(figures).getAllByText("0")).toHaveLength(4);
    expect(screen.getByText("No listings yet.")).toBeVisible();
    expect(screen.getAllByText("No posts in this period.")).toHaveLength(3);
    expect(screen.queryByText("Backend crop")).not.toBeInTheDocument();
  });

  it("shows moderators posting averages without account signup figures", async () => {
    setup({ moderator: true });
    await screen.findByText("Backend crop");
    expect(screen.getByText("Posts per week")).toBeVisible();
    expect(screen.queryByText("New accounts")).not.toBeInTheDocument();
  });
});
