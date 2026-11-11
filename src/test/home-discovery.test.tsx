import { cleanup, fireEvent, render as renderTree, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactElement, ReactNode } from "react";

import { QueryWrapper, storeSession } from "@/test/query";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("@tanstack/react-router", () => ({
  getRouteApi: () => ({ useSearch: () => ({ mode: "buy" }), useNavigate: () => navigate }),
  useNavigate: () => navigate,
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ location: { pathname: "/", search: {} } }),
  Link: ({
    to,
    search,
    params,
    hash,
    children,
    ...props
  }: {
    to: string;
    search?: Record<string, string>;
    params?: Record<string, string>;
    hash?: string;
    children: ReactNode;
  }) => (
    <a
      href={`${to.replace(/\$(\w+)/g, (_, key: string) => params?.[key] ?? key)}${search && Object.keys(search).length ? `?${new URLSearchParams(search)}` : ""}${hash ? `#${hash}` : ""}`}
      {...props}
    >
      {children}
    </a>
  ),
}));

vi.mock("@/features/marketplace/components/simple-home/listing-carousel", () => ({
  ListingCarousel: ({ posts }: { posts: { productName: string }[] }) => (
    <div>
      {posts.map((post) => (
        <p key={post.productName}>{post.productName}</p>
      ))}
    </div>
  ),
}));

import { DashboardListingForm } from "@/features/dashboard/components/dashboard-listing-form";
import { PostAuthLink } from "@/features/marketplace/components/post-auth-link";
import { HomeSearch } from "@/features/marketplace/components/home-search";
import { HomeHero } from "@/features/marketplace/components/home-hero";
import { FeaturedIois } from "@/features/marketplace/components/featured-iois";
import { HomeTendersEvents } from "@/features/marketplace/components/simple-home/home-tenders-events";
import { HomePage } from "@/features/marketplace/pages/home-page";
import { discoveryIntent } from "@/features/marketplace/lib/marketplace-mode";

const render = (ui: ReactElement) => renderTree(ui, { wrapper: QueryWrapper });

beforeEach(() => {
  navigate.mockClear();
  localStorage.clear();
  // The live market is empty unless a test says otherwise.
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json([])),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("Homepage carousels", () => {
  // jsdom has no layout observers; keep the real carousel mounted for link/filter checks.
  beforeEach(() => {
    class LayoutObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("IntersectionObserver", LayoutObserver);
    vi.stubGlobal("ResizeObserver", LayoutObserver);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the hero to a calm intro with no listings", () => {
    render(<HomeHero />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Find your next trade.");
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("invites the first listings instead of empty tabs, sample cards, or inflated counts", async () => {
    render(<FeaturedIois mode="sell" />);
    // Placeholders while the market loads, then the invitation for an empty market.
    expect(screen.getByRole("status")).toHaveTextContent("Loading listings");
    expect(
      await screen.findByRole("heading", { name: "Be the first to list on ANKUARU" }),
    ).toBeVisible();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    expect(screen.queryAllByRole("article")).toHaveLength(0);
    expect(screen.getByRole("link", { name: "Post a sell offer" })).toHaveAttribute(
      "href",
      `/login?next=${encodeURIComponent("/dashboard/post-listing?intent=sell")}`,
    );
    expect(screen.getByRole("link", { name: "Post a buy request" })).toHaveAttribute(
      "href",
      `/login?next=${encodeURIComponent("/dashboard/post-listing?intent=buy")}`,
    );
  });

  it("shows published tenders and events from their public feeds without demo cards", async () => {
    const tender = {
      id: "tender-id",
      title: "Published coffee tender",
      summary: "Seeking qualified coffee suppliers.",
      category: "Export",
      publishedAt: "2026-10-12T00:00:00.000Z",
      source: "Coffee Authority",
    };
    const event = {
      id: "event-id",
      title: "Published trade event",
      summary: "Meet buyers and exporters.",
      category: "Market",
      publishedAt: "2026-10-14T00:00:00.000Z",
      source: "Trade Association",
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/api/content/tenders")) return Response.json([tender]);
      if (url.pathname.endsWith("/api/content/events")) return Response.json([event]);
      return Response.json([]);
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<HomeTendersEvents />);

    expect(await screen.findByText(tender.title)).toBeVisible();
    expect(screen.getByText(event.title)).toBeVisible();
    expect(screen.getByText(tender.summary)).toBeVisible();
    expect(screen.getByText(event.source)).toBeVisible();
    expect(screen.queryByText("Demo")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Published coffee tender/ })).toHaveAttribute(
      "href",
      "/tenders/tender-id",
    );
    expect(screen.getByRole("link", { name: /Published trade event/ })).toHaveAttribute(
      "href",
      "/events/event-id",
    );
    const requestedUrls = fetchMock.mock.calls.map(([url]) => new URL(String(url)));
    expect(
      requestedUrls
        .find((url) => url.pathname.endsWith("/api/content/tenders"))
        ?.searchParams.get("limit"),
    ).toBe("6");
    expect(
      requestedUrls
        .find((url) => url.pathname.endsWith("/api/content/events"))
        ?.searchParams.get("limit"),
    ).toBe("6");
  });
});

describe("Home discovery", () => {
  it("searches sell offers while the visitor is in buying mode", () => {
    render(<HomeSearch mode="buy" onModeChange={vi.fn()} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Search marketplace" }), {
      target: { value: "Guji" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(navigate).toHaveBeenCalledWith({
      to: "/explore/offers",
      search: { intent: "sell", q: "Guji" },
    });
    expect(JSON.parse(localStorage.getItem("ankuaru-preferences")!).state.recentSearches).toEqual([
      "Guji",
    ]);
  });

  it("asks buy or sell first, then marks the choice", () => {
    const onModeChange = vi.fn();
    const { rerender } = render(<HomeSearch onModeChange={onModeChange} />);
    expect(screen.getByRole("heading", { name: "What would you like to do?" })).toBeVisible();
    const sell = screen.getByRole("button", { name: /I want to sell/ });
    expect(sell).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(sell);
    expect(onModeChange).toHaveBeenCalledWith("sell");
    rerender(<HomeSearch mode="sell" onModeChange={onModeChange} />);
    expect(screen.getByRole("button", { name: /I want to sell/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.queryByRole("link", { name: /Browse all listings/ })).not.toBeInTheDocument();
  });

  it("tells signed-out visitors they'll sign in before seeing listings", () => {
    const onModeChange = vi.fn();
    render(<HomeSearch onModeChange={onModeChange} signedIn={false} />);
    expect(screen.getByText(/asked to sign in first/)).toBeVisible();
    expect(screen.queryByRole("link", { name: /Browse all listings/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /I want to buy/ }));
    expect(onModeChange).toHaveBeenCalledWith("buy");
  });

  it("keeps the search hidden until the visitor picks a side", () => {
    const { rerender } = render(<HomeSearch onModeChange={vi.fn()} />);
    expect(screen.queryByRole("textbox", { name: "Search marketplace" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Coffee" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Browse all listings/ })).toHaveAttribute(
      "href",
      "/explore/offers?intent=all",
    );
    rerender(<HomeSearch mode="buy" onModeChange={vi.fn()} />);
    expect(screen.getByRole("textbox", { name: "Search marketplace" })).toBeVisible();
    expect(screen.queryByRole("link", { name: /Browse all listings/ })).not.toBeInTheDocument();
  });

  it("keeps Coffee browse suggestions on the current listing intent", () => {
    render(<HomeSearch mode="sell" onModeChange={vi.fn()} />);
    fireEvent.focus(screen.getByRole("textbox", { name: "Search marketplace" }));
    const url = new URL(
      screen.getByRole("link", { name: "Browse Coffee →" }).getAttribute("href")!,
      "https://example.test",
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      category: "coffee",
      intent: "buy",
    });
  });

  it("uses a structured category filter for the listings the seller should see", () => {
    render(<HomeSearch mode="sell" onModeChange={vi.fn()} />);
    const url = new URL(
      screen.getByRole("link", { name: "Sesame" }).getAttribute("href")!,
      "https://example.test",
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      category: "oil-seeds",
      intent: "buy",
    });
  });

  it("maps buying to sell offers and selling to buy requests", () => {
    expect(discoveryIntent("buy")).toBe("sell");
    expect(discoveryIntent("sell")).toBe("buy");
  });

  it("ignores malformed recent searches and dismisses suggestions with Escape", () => {
    localStorage.setItem("ankuaru-recent-searches", '{"unexpected":"value"}');
    render(<HomeSearch mode="buy" onModeChange={vi.fn()} />);
    const input = screen.getByRole("textbox", { name: "Search marketplace" });
    fireEvent.focus(input);
    expect(screen.getByRole("link", { name: "Browse Coffee →" })).toBeInTheDocument();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("link", { name: "Browse Coffee →" })).not.toBeInTheDocument();
  });

  it("shows a static intro instead of bundled sample news when none is published", () => {
    render(<HomeHero />);
    expect(screen.getByRole("heading", { name: "Find your next trade." })).toBeVisible();
    expect(screen.queryByText("Export Coffee Minimum Price Data")).not.toBeInTheDocument();
  });

  it("shows published news but keeps the marketplace behind sign-in for guests", async () => {
    vi.stubEnv("VITE_DEMO_DATA", "true");
    const listing = {
      id: "listing-live",
      owner_id: "trader-live",
      reference: "ANK-LIVE-1",
      intent: "sell",
      category: "coffee",
      product: "export-coffee",
      product_name: "Live Export Coffee",
      quantity: "25 MT",
      price_amount: 4200,
      price_currency: "USD",
      available_from: null,
      description: null,
      image_url: null,
      region: "Sidama",
      grade: "G1",
      process: "Washed",
      transaction_type: null,
      source: "web",
      source_reference: null,
      status: "Active",
      created_at: "2026-11-09T08:00:00.000Z",
      owner_name: "Live Union",
      owner_verified: true,
    };
    const news = {
      id: "news-live",
      title: "Live market bulletin",
      titleAm: null,
      summary: "Published from content management.",
      body: "Current published content.",
      category: "Market",
      publishedAt: "2026-11-09T08:00:00.000Z",
      source: "ANKUARU",
      imageUrl: null,
      featured: true,
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        Response.json(url.includes("/api/listings") ? [listing] : [news]),
      ),
    );
    render(<HomePage />, { wrapper: QueryWrapper });

    expect(await screen.findAllByText("Live market bulletin")).not.toHaveLength(0);
    expect(screen.getByRole("heading", { name: "Sign in to view the marketplace" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Explore the market" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in or create account" })).toBeVisible();
    expect(screen.queryByText("Live Export Coffee")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "What do you want to do?" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Gedeo Highlands Cooperative")).not.toBeInTheDocument();
  });

  it("shows live buy and sell listings on the landing page after sign-in", async () => {
    storeSession("trader-live");
    const listing = {
      id: "listing-live",
      owner_id: "trader-live",
      reference: "ANK-LIVE-1",
      intent: "sell",
      category: "coffee",
      product: "export-coffee",
      product_name: "Live Export Coffee",
      quantity: "25 MT",
      price_amount: 4200,
      price_currency: "USD",
      available_from: null,
      description: null,
      image_url: null,
      region: "Sidama",
      grade: "G1",
      process: "Washed",
      transaction_type: null,
      source: "web",
      source_reference: null,
      status: "Active",
      created_at: "2026-11-09T08:00:00.000Z",
      owner_name: "Live Union",
      owner_verified: true,
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => Response.json(url.includes("/api/listings") ? [listing] : [])),
    );
    render(<HomePage />, { wrapper: QueryWrapper });

    expect(await screen.findAllByText("Live Export Coffee")).toHaveLength(2);
    expect(
      screen.queryByRole("link", { name: "Sign in or create account" }),
    ).not.toBeInTheDocument();
  });
});

describe("Posting from the dashboard", () => {
  it("highlights the selected buy or sell card in green", async () => {
    storeSession();
    render(<DashboardListingForm intent="buy" />);
    const buyCard = await screen.findByRole("button", { name: /I want to Buy/ });
    const sellCard = screen.getByRole("button", { name: /I want to Sell/ });

    expect(buyCard.className).toContain("bg-emerald-700");
    expect(sellCard.className).not.toContain("bg-emerald-700");
  });

  it("asks guests to sign in and returns to the dedicated posting page", () => {
    render(<DashboardListingForm intent="buy" />);
    expect(screen.queryByText("Step 1: Type")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in to post" })).toHaveAttribute(
      "href",
      `/login?next=${encodeURIComponent("/dashboard/post-listing?intent=buy")}`,
    );
  });

  it.each(["buy", "sell"] as const)(
    "opens the dashboard posting form with %s selected",
    (intent) => {
      storeSession();
      render(
        <>
          <PostAuthLink intent={intent}>Post now</PostAuthLink>
          <DashboardListingForm intent={intent} />
        </>,
      );
      expect(screen.getByRole("link", { name: "Post now" })).toHaveAttribute(
        "href",
        `/dashboard/post-listing?intent=${intent}`,
      );
      expect(screen.getByText("Step 1: Type")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Continue" }));
      expect(screen.getByText("Step 2: Product")).toBeInTheDocument();
      expect(JSON.parse(localStorage.getItem("ankuaru-ioi-draft")!).state.draft.intent).toBe(
        intent,
      );
    },
  );

  it("restores the saved draft on the posting page", () => {
    storeSession();
    localStorage.setItem(
      "ankuaru-ioi-draft",
      JSON.stringify({
        intent: "sell",
        categoryId: "coffee",
        productId: "export-coffee",
        quantity: "25 MT",
      }),
    );
    render(<DashboardListingForm />);
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByDisplayValue("25 MT")).toBeInTheDocument();
  });

  it("publishes the listing through the API with the trader's session", async () => {
    storeSession();
    localStorage.setItem(
      "ankuaru-ioi-draft",
      JSON.stringify({
        intent: "sell",
        categoryId: "coffee",
        productId: "export-coffee",
        region: "guji",
        grade: "1",
        quantity: "25 MT",
        priceAmount: "4200",
      }),
    );
    const fetch = vi.fn(async (_url: string, init?: RequestInit) =>
      Response.json(
        { id: "lst_new", reference: "ANK-IOI-2026-new", ...JSON.parse(String(init?.body)) },
        { status: 201 },
      ),
    );
    vi.stubGlobal("fetch", fetch);
    render(<DashboardListingForm />);
    while (!screen.queryByRole("button", { name: "Submit for approval" })) {
      fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    }
    fireEvent.click(screen.getByRole("button", { name: "Submit for approval" }));

    expect(await screen.findByText("Listing published")).toBeVisible();
    expect(screen.getByText(/ANK-IOI-2026-new is live/)).toBeVisible();
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe("http://localhost:4000/api/listings");
    expect(init?.headers).toMatchObject({ authorization: `Bearer ${"t".repeat(43)}` });
    expect(JSON.parse(String(init?.body))).toEqual({
      intent: "sell",
      category: "coffee",
      product: "export-coffee",
      price_amount: 4200,
      price_currency: "USD",
      quantity: "25 MT",
      region: "guji",
      grade: "1",
    });
    expect(localStorage.getItem("ankuaru-ioi-draft")).toBeNull();
  });

  it("keeps the draft and shows the API's reason when publishing fails", async () => {
    storeSession();
    localStorage.setItem(
      "ankuaru-ioi-draft",
      JSON.stringify({ intent: "buy", categoryId: "coffee", productId: "export-coffee" }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          { error: "invalid_price", message: "Price must be a non-negative number." },
          { status: 400 },
        ),
      ),
    );
    render(<DashboardListingForm />);
    while (!screen.queryByRole("button", { name: "Submit for approval" })) {
      fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    }
    fireEvent.click(screen.getByRole("button", { name: "Submit for approval" }));
    expect(await screen.findByText("Price must be a non-negative number.")).toBeVisible();
    expect(localStorage.getItem("ankuaru-ioi-draft")).not.toBeNull();
  });
});

describe("The chosen side drives the homepage", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  async function loadWithListings() {
    vi.resetModules();
    vi.stubEnv("VITE_DEMO_DATA", "true");
    const [{ FeaturedIois: Featured }, { HowItWorks }, { SellerCta }] = await Promise.all([
      import("@/features/marketplace/components/featured-iois"),
      import("@/features/marketplace/components/how-it-works"),
      import("@/features/marketplace/components/seller-cta"),
    ]);
    return { Featured, HowItWorks, SellerCta };
  }

  it("shows buyers only sell offers, buying steps and a buy-request prompt", async () => {
    const { Featured, HowItWorks, SellerCta } = await loadWithListings();
    render(
      <>
        <Featured mode="buy" />
        <HowItWorks mode="buy" />
        <SellerCta mode="buy" />
      </>,
    );
    expect(screen.getByRole("heading", { name: "Sell offers for you" })).toBeVisible();
    expect(screen.getAllByRole("link", { name: /View offer/ }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: /View request/ })).not.toBeInTheDocument();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    expect(screen.getByRole("heading", { name: "How buying works" })).toBeVisible();
    expect(screen.getByRole("link", { name: /Post a buy request/ })).toBeVisible();
  });

  it("shows sellers only buy requests, selling steps and a sell-offer prompt", async () => {
    const { Featured, HowItWorks, SellerCta } = await loadWithListings();
    render(
      <>
        <Featured mode="sell" />
        <HowItWorks mode="sell" />
        <SellerCta mode="sell" />
      </>,
    );
    expect(screen.getByRole("heading", { name: "Buyers looking for supply" })).toBeVisible();
    expect(screen.queryByRole("link", { name: /View offer/ })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "How selling works" })).toBeVisible();
    expect(screen.getByRole("link", { name: /Post a sell offer/ })).toBeVisible();
  });

  it("rotates only news in the hero, with only slide controls", async () => {
    class LayoutObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("IntersectionObserver", LayoutObserver);
    vi.stubGlobal("ResizeObserver", LayoutObserver);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {} })),
    );
    vi.resetModules();
    vi.stubEnv("VITE_DEMO_DATA", "true");
    const { HomeHero: Hero } = await import("@/features/marketplace/components/home-hero");
    render(<Hero />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Find your next trade.");
    expect(screen.queryByRole("link", { name: /View (offer|request)/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Read the story/ }).length).toBeGreaterThan(0);
    expect(screen.queryByText("What's new")).not.toBeInTheDocument();
    const pause = screen.getByRole("button", { name: "Pause slideshow" });
    fireEvent.click(pause);
    expect(screen.getByRole("button", { name: "Play slideshow" })).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("says plainly when there are no listings for the visitor's side", async () => {
    render(<FeaturedIois mode="buy" />);
    expect(
      await screen.findByText(/No listings yet. New sell offers will appear here./),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^Post a/ })).not.toBeInTheDocument();
  });
});
