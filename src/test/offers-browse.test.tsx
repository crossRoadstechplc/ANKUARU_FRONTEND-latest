import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useSyncExternalStore, type ComponentProps, type ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { OfferSearch } from "@/features/marketplace/types/commodity";

/** The market's listings; a test can add one to simulate a new arrival. */
const market = vi.hoisted(() => ({
  posts: [] as import("@/features/marketplace/types/commodity").MarketPost[],
}));

/** A minimal router: `navigate` updates the search and re-renders, like the real one. */
const router = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  const state = {
    filters: {} as OfferSearch,
    listeners,
    navigate: vi.fn(({ search }: { search: OfferSearch }) => {
      state.filters = search;
      listeners.forEach((listener) => listener());
    }),
  };
  return state;
});
const subscribe = (listener: () => void) => {
  router.listeners.add(listener);
  return () => router.listeners.delete(listener);
};

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useSearch: () => useSyncExternalStore(subscribe, () => router.filters),
  useNavigate: () => router.navigate,
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ location: { pathname: "/explore/offers", search: router.filters } }),
  Link: ({
    to,
    search,
    params,
    hash,
    preload: _preload,
    state: _state,
    ...props
  }: ComponentProps<"a"> & {
    to: string;
    search?: Record<string, string> | true;
    params?: Record<string, string>;
    hash?: string;
    preload?: string;
    state?: unknown;
  }) => (
    <a
      href={`${to.replace(/\$(\w+)/g, (_, key: string) => params?.[key] ?? key)}${search && search !== true && Object.keys(search).length ? `?${new URLSearchParams(search)}` : ""}${hash ? `#${hash}` : ""}`}
      {...props}
    />
  ),
}));

// Listing behavior uses isolated fixtures, never runtime demo records or the API.
vi.mock("@/features/marketplace/hooks/use-market-posts", async () => {
  return { useMarketPosts: () => ({ posts: market.posts, isPending: false, error: null }) };
});
import { browsePosts as marketPosts } from "@/test/fixtures/market-posts";
import { useCompareStore } from "@/features/marketplace/stores/compare-store";
import {
  DEFAULT_OFFER_SEARCH,
  filterMarketPosts,
} from "@/features/marketplace/lib/market-post-filters";
import { Route } from "@/routes/explore.offers.index";

const OffersPage = Route.options.component as ComponentType;
const listingLinks = () =>
  within(screen.getByRole("region", { name: /All opportunities|Sell offers|Buy requests/ }))
    .getAllByRole("link")
    .filter((link) => link.getAttribute("href")?.startsWith("/explore/offers/post_"));

beforeEach(() => {
  class LayoutObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", LayoutObserver);
  vi.stubGlobal("ResizeObserver", LayoutObserver);
  router.filters = { ...DEFAULT_OFFER_SEARCH };
  router.navigate.mockClear();
  useCompareStore.getState().clear();
  market.posts = marketPosts;
  // jsdom has no layout, so no scrolling.
  Element.prototype.scrollIntoView ??= () => {};
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Offers browsing", () => {
  it("uses the shared header and footer and shows detailed listings", () => {
    render(<OffersPage />);
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(
      within(screen.getByRole("contentinfo")).getByText("No live transactions"),
    ).toBeInTheDocument();
    const newest = filterMarketPosts(marketPosts, DEFAULT_OFFER_SEARCH)[0]!;
    expect(listingLinks()[0]).toHaveAttribute("href", `/explore/offers/${newest.id}`);
    expect(within(listingLinks()[0]!).getByText(newest.description!)).toBeInTheDocument();
    fireEvent.error(within(listingLinks()[0]!).getByRole("img"));
    expect(within(listingLinks()[0]!).getByText("Product photo unavailable")).toBeInTheDocument();
  });

  it("keeps category shortcuts actionable and exposes additional filters", () => {
    router.filters = {
      ...DEFAULT_OFFER_SEARCH,
      intent: "sell",
      category: "coffee",
      product: "export-coffee",
    };
    render(<OffersPage />);
    const shortcuts = within(screen.getByRole("navigation", { name: "Commodity shortcuts" }));
    fireEvent.click(shortcuts.getByRole("button", { name: /Oil Seeds/ }));
    expect(router.navigate).toHaveBeenLastCalledWith({
      search: { ...router.filters, category: "oil-seeds", product: "all" },
      replace: true,
    });
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    const sidebar = within(screen.getByRole("dialog", { name: "Filter listings" }));
    fireEvent.click(sidebar.getByRole("button", { name: "More filters" }));
    expect(sidebar.getByRole("button", { name: "Fewer filters" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    fireEvent.change(sidebar.getByRole("spinbutton", { name: "Max price (USD)" }), {
      target: { value: "1500" },
    });
    expect(router.navigate).toHaveBeenLastCalledWith({
      search: { ...router.filters, priceMax: "1500" },
      replace: true,
    });
  });

  it("sorts listings and resets pagination when changing order", () => {
    router.filters = { ...DEFAULT_OFFER_SEARCH, status: "all" };
    render(<OffersPage />);
    fireEvent.click(screen.getByRole("button", { name: /Show \d+ more listings/ }));
    expect(listingLinks().length).toBeGreaterThan(12);
    fireEvent.change(screen.getByRole("combobox", { name: "Sort by" }), {
      target: { value: "oldest" },
    });
    const oldest = filterMarketPosts(marketPosts, router.filters).at(-1)!;
    expect(listingLinks()).toHaveLength(12);
    expect(listingLinks()[0]).toHaveAttribute("href", `/explore/offers/${oldest.id}`);
    fireEvent.change(screen.getByRole("combobox", { name: "Sort by" }), {
      target: { value: "closing" },
    });
    expect(within(listingLinks()[0]!).getByText("Closing Soon")).toBeInTheDocument();
  });

  it("preserves listing type and filters when searching and removes dependent product filters", () => {
    router.filters = {
      ...DEFAULT_OFFER_SEARCH,
      intent: "sell",
      category: "coffee",
      product: "export-coffee",
    };
    render(<OffersPage />);
    fireEvent.change(screen.getByRole("textbox", { name: "Search marketplace" }), {
      target: { value: "Guji" },
    });
    fireEvent.submit(screen.getByRole("search"));
    expect(router.navigate).toHaveBeenLastCalledWith({
      search: { ...router.filters, q: "Guji" },
      replace: true,
    });
    fireEvent.click(screen.getByRole("button", { name: "Remove coffee filter" }));
    expect(router.navigate).toHaveBeenLastCalledWith({
      search: { ...router.filters, category: "all", product: "all" },
      replace: true,
    });
  });

  it("clears an empty search without switching the selected listing type", () => {
    router.filters = { ...DEFAULT_OFFER_SEARCH, intent: "buy", q: "no matching commodity" };
    render(<OffersPage />);
    expect(screen.getByRole("heading", { name: "No matching listings" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(router.navigate).toHaveBeenLastCalledWith({
      search: { ...DEFAULT_OFFER_SEARCH, intent: "buy" },
      replace: true,
    });
  });

  it("toggles quick filters, offers price sorting, and saves searches", () => {
    router.filters = { ...DEFAULT_OFFER_SEARCH, verified: "yes" };
    render(<OffersPage />);
    const quick = within(screen.getByRole("group", { name: "Quick filters" }));
    expect(quick.getByRole("button", { name: "Verified only" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(quick.getByRole("button", { name: "Ready to ship" }));
    expect(router.navigate).toHaveBeenLastCalledWith({
      search: { ...router.filters, ready: "yes" },
      replace: true,
    });
    fireEvent.click(quick.getByRole("button", { name: "Verified only" }));
    expect(router.navigate).toHaveBeenLastCalledWith({
      search: { ...router.filters, verified: "all" },
      replace: true,
    });

    fireEvent.change(screen.getByRole("combobox", { name: "Sort by" }), {
      target: { value: "price-asc" },
    });
    const cheapest = filterMarketPosts(marketPosts, router.filters)
      .filter((post) => post.priceAmount != null)
      .sort((a, b) => a.priceAmount! - b.priceAmount!)[0]!;
    expect(listingLinks()[0]).toHaveAttribute("href", `/explore/offers/${cheapest.id}`);

    fireEvent.click(screen.getByRole("button", { name: "Save search" }));
    expect(screen.getByRole("button", { name: "Search saved" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      JSON.parse(localStorage.getItem("ankuaru-saved-searches")!).state.searches[0],
    ).toMatchObject({
      // The toggles above switched "Ready to ship" on and "Verified only" off.
      label: "Ready to ship",
      params: { ready: "yes" },
    });
  });

  it("lets users hide prices and open the mobile filter panel", () => {
    render(<OffersPage />);
    fireEvent.click(screen.getByRole("button", { name: "Hide prices" }));
    expect(screen.getByRole("button", { name: "Show prices" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getAllByText("••••").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    const dialog = within(screen.getByRole("dialog", { name: "Filter listings" }));
    fireEvent.click(dialog.getByRole("button", { name: "More filters" }));
    expect(dialog.getByRole("spinbutton", { name: "Max price (USD)" })).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: /Show \d+ results/ }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  it("keeps sort order and shown pages in the URL, and keeps the sort when filters change", () => {
    router.filters = { ...DEFAULT_OFFER_SEARCH, status: "all" };
    render(<OffersPage />);
    fireEvent.click(screen.getByRole("button", { name: /Show \d+ more listings/ }));
    expect(router.filters.page).toBe(2);
    fireEvent.change(screen.getByRole("combobox", { name: "Sort by" }), {
      target: { value: "price-desc" },
    });
    expect(router.filters).toMatchObject({ sort: "price-desc", page: 1 });
    fireEvent.click(
      within(screen.getByRole("group", { name: "Quick filters" })).getByRole("button", {
        name: "Ready to ship",
      }),
    );
    expect(router.filters).toMatchObject({ sort: "price-desc", page: 1, ready: "yes" });
    fireEvent.click(screen.getAllByRole("button", { name: "Clear all" })[0]!);
    expect(router.filters).toMatchObject({ sort: "price-desc", ready: "all" });
  });

  it("opens the URL's page of results directly", () => {
    router.filters = { ...DEFAULT_OFFER_SEARCH, status: "all", page: 2 };
    render(<OffersPage />);
    expect(listingLinks().length).toBe(
      Math.min(24, filterMarketPosts(marketPosts, router.filters).length),
    );
  });

  it("previews listings in a quick view and steps through the results", () => {
    render(<OffersPage />);
    const [first, second] = filterMarketPosts(marketPosts, DEFAULT_OFFER_SEARCH);
    fireEvent.click(screen.getByRole("button", { name: `Quick view of ${first!.productName}` }));
    const panel = within(screen.getByRole("dialog", { name: first!.productName }));
    expect(panel.getByText(/Listing 1 of/)).toBeInTheDocument();
    expect(panel.getByRole("link", { name: /View and/ })).toHaveAttribute(
      "href",
      `/explore/offers/${first!.id}`,
    );
    fireEvent.click(panel.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("dialog", { name: second!.productName })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowLeft" });
    expect(screen.getByRole("dialog", { name: first!.productName })).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Save" }));
    expect(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Saved" }),
    ).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows coffee-only quick filters only where they apply, and no duplicate type radios", () => {
    router.filters = { ...DEFAULT_OFFER_SEARCH, category: "oil-seeds" };
    render(<OffersPage />);
    const quick = within(screen.getByRole("group", { name: "Quick filters" }));
    expect(quick.queryByRole("button", { name: "Grade 1" })).not.toBeInTheDocument();
    expect(quick.queryByRole("button", { name: "Washed" })).not.toBeInTheDocument();
    expect(quick.getByRole("button", { name: "Verified only" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    const sidebar = within(screen.getByRole("dialog", { name: "Filter listings" }));
    expect(sidebar.queryByRole("radio", { name: /Sell offers/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Search origin" })).not.toBeInTheDocument();
  });
  it("suggests which single filter to remove when nothing matches", () => {
    router.filters = { ...DEFAULT_OFFER_SEARCH, category: "coffee", q: "no such lot" };
    render(<OffersPage />);
    const suggestions = within(screen.getByRole("list", { name: "Filters to remove" }));
    const expected = filterMarketPosts(marketPosts, { ...router.filters, q: "" }).length;
    fireEvent.click(
      suggestions.getByRole("button", { name: new RegExp(`no such lot.*${expected} listings`) }),
    );
    expect(router.filters.q).toBe("");
    expect(router.filters.category).toBe("coffee");
  });

  it("compares picked listings side by side, up to four", () => {
    render(<OffersPage />);
    const boxes = () => screen.getAllByRole("checkbox", { name: /^Compare / });
    fireEvent.click(boxes()[0]!);
    const tray = within(screen.getByRole("region", { name: "Listings to compare" }));
    expect(tray.getByRole("button", { name: "Pick one more to compare" })).toBeDisabled();
    for (const index of [1, 2, 3]) fireEvent.click(boxes()[index]!);
    expect(boxes()[4]).toBeDisabled();

    fireEvent.click(tray.getByRole("button", { name: "Compare 4" }));
    const dialog = within(screen.getByRole("dialog", { name: "Compare listings" }));
    expect(dialog.getAllByRole("columnheader")).toHaveLength(5);
    fireEvent.click(dialog.getAllByRole("button", { name: /from comparison$/ })[0]!);
    expect(dialog.getAllByRole("columnheader")).toHaveLength(4);
  });

  it("holds listings that arrive while browsing behind a notice", () => {
    const { rerender } = render(<OffersPage />);
    const before = listingLinks().length;
    const arrival = {
      ...marketPosts[0]!,
      id: "post_arrival",
      productName: "Fresh arrival",
      postedAt: new Date().toISOString(),
      status: "Active" as const,
    };
    market.posts = [arrival, ...marketPosts];
    rerender(<OffersPage />);
    expect(listingLinks()).toHaveLength(before);
    expect(screen.queryByText("Fresh arrival")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /1 new listing · Show/ }));
    expect(listingLinks()[0]).toHaveAttribute("href", "/explore/offers/post_arrival");
  });
});
