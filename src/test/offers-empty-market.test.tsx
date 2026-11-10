import { cleanup, render, screen } from "@testing-library/react";

import { QueryWrapper } from "@/test/query";
import type { ComponentProps, ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_OFFER_SEARCH } from "@/features/marketplace/lib/market-post-filters";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useSearch: () => DEFAULT_OFFER_SEARCH,
  useNavigate: () => vi.fn(),
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ location: { pathname: "/explore/offers", search: {} } }),
  Link: ({ to, ...props }: ComponentProps<"a"> & { to: string }) => <a href={to} {...props} />,
}));

import { Route } from "@/routes/explore.offers.index";

const OffersPage = Route.options.component as ComponentType;

beforeEach(() => {
  class LayoutObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", LayoutObserver);
  vi.stubGlobal("ResizeObserver", LayoutObserver);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json([])),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Offers browsing with no live listings", () => {
  it("says the market is empty instead of suggesting the visitor clear filters", async () => {
    render(<OffersPage />, { wrapper: QueryWrapper });
    expect(await screen.findByText(/No listings yet/)).toBeVisible();
    expect(screen.queryByRole("heading", { name: "No matching listings" })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Quick filters" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Post a sell offer" })).toBeInTheDocument();
  });

  it("says when the market cannot be reached instead of claiming it is empty", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    render(<OffersPage />, { wrapper: QueryWrapper });
    expect(await screen.findByRole("alert")).toHaveTextContent("could not be loaded");
    expect(screen.queryByText(/No listings yet/)).not.toBeInTheDocument();
  });
});
