import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, isNotFound, rootRouteId } from "@tanstack/react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it.each([
    "/themes",
    "/explore/offers",
    "/post",
    "/login",
    "/dashboard",
    "/dashboard/inquiries",
    "/dashboard/saved",
    "/dashboard/activity",
    "/dashboard/profile",
    "/dashboard/post-listing",
    "/dashboard/settings",
    "/admin",
    "/admin/login",
    "/admin/verification",
    "/admin/moderation",
    "/admin/settings",
  ])("matches %s", (path) => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });

    expect(router.matchRoutes(path).at(-1)?.routeId).not.toBe(rootRouteId);
  });
});

describe("Listing detail routes", () => {
  const listing = {
    id: "lst_live",
    owner_id: "trader-1",
    reference: "ANK-IOI-2026-live",
    intent: "sell",
    category: "coffee",
    product: "export-coffee",
    quantity: "480 Quintal",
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
    created_at: "2026-11-01T08:00:00.000Z",
    owner_name: "Sidama Union",
    owner_verified: true,
  };
  beforeEach(() => {
    // The API knows one live listing; anything else is a 404.
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        url.endsWith(`/api/listings/${listing.id}`)
          ? Response.json(listing)
          : Response.json({ error: "listing_not_found" }, { status: 404 }),
      ),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it("loads a live listing from the API", async () => {
    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: [`/explore/offers/${listing.id}`] }),
      context: { queryClient: new QueryClient() },
    });
    await router.load();
    const match = router.state.matches.at(-1);
    expect(match?.routeId).toBe("/explore/offers/$postId");
    expect(match?.loaderData).toMatchObject({
      post: {
        id: listing.id,
        productId: "export-coffee",
        productName: "Export Coffee",
        region: "sidama",
        grade: "1",
        process: "washed",
        quantityValue: 480,
        quantityUnit: "Quintal",
        displayName: "Sidama Union",
        verifiedSupplier: true,
      },
    });
  });

  it.each(["sample-coffee", "sample-sesame", "sample-chickpeas", "sample-teff", "post_002"])(
    "does not load retired demo listing %s",
    async (postId) => {
      const router = createRouter({
        routeTree,
        history: createMemoryHistory({ initialEntries: [`/explore/offers/${postId}`] }),
        context: { queryClient: new QueryClient() },
      });
      await router.load();
      expect(router.state.matches.some((match) => isNotFound(match.error))).toBe(true);
    },
  );
  it("keeps unknown listing IDs as not found", async () => {
    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: ["/explore/offers/unknown-listing"] }),
      context: { queryClient: new QueryClient() },
    });
    await router.load();
    expect(router.state.matches.some((match) => isNotFound(match.error))).toBe(true);
  });
});

describe("Published tender and event detail routes", () => {
  const tender = {
    id: "tender-live",
    title: "Live tender",
    summary: "A real procurement opportunity.",
    body: "Full tender details.",
    category: "Export",
    publishedAt: "2026-11-01T08:00:00.000Z",
    source: "Coffee Authority",
    imageUrl: null,
  };
  const event = {
    id: "event-live",
    title: "Live event",
    summary: "A real trade event.",
    body: "Full event details.",
    category: "Market",
    publishedAt: "2026-11-02T08:00:00.000Z",
    source: "Trade Association",
    imageUrl: null,
  };

  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.endsWith(`/api/content/tenders/${tender.id}`)) return Response.json(tender);
        if (url.endsWith(`/api/content/events/${event.id}`)) return Response.json(event);
        return Response.json([]);
      }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["/tenders/tender-live", "/tenders_/$tenderId", "tenders", tender],
    ["/events/event-live", "/events_/$eventId", "events", event],
  ])("loads the published item for %s", async (path, routeId, kind, expected) => {
    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: [path] }),
      context: { queryClient: new QueryClient() },
    });

    await router.load();

    const match = router.state.matches.at(-1);
    expect(match?.routeId).toBe(routeId);
    expect(match?.loaderData).toEqual({ item: expected });
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining(`/api/content/${kind}/${expected.id}`),
    );
  });

  it.each(["/tenders/unknown", "/events/unknown"])(
    "returns not found for an unpublished item at %s",
    async (path) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () =>
          Response.json(
            { error: "content_not_found", message: "The requested content was not found." },
            { status: 404 },
          ),
        ),
      );
      const router = createRouter({
        routeTree,
        history: createMemoryHistory({ initialEntries: [path] }),
        context: { queryClient: new QueryClient() },
      });

      await router.load();

      expect(router.state.matches.some((match) => isNotFound(match.error))).toBe(true);
    },
  );
});

describe("Legacy posting links", () => {
  it.each([
    ["/post", {}],
    ["/post?intent=buy", { intent: "buy" }],
    ["/post?intent=sell", { intent: "sell" }],
    ["/dashboard/profile#post-listing", {}],
    ["/dashboard/profile?intent=buy#post-listing", { intent: "buy" }],
    ["/dashboard/profile?intent=sell#post-listing", { intent: "sell" }],
  ])("redirects %s to the dedicated dashboard posting page", async (path, search) => {
    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: [path as string] }),
      context: { queryClient: new QueryClient() },
    });
    await router.load();
    await vi.waitFor(() => {
      expect(router.state.location.pathname).toBe("/dashboard/post-listing");
      expect(router.state.location.hash).toBe("");
      expect(router.state.location.search).toEqual(search);
    });
  });

  it.each([
    ["/dashboard/iois?create=1", {}],
    ["/dashboard/iois?create=1&intent=buy", { intent: "buy" }],
    ["/dashboard/iois?create=1&intent=sell", { intent: "sell" }],
  ])("moves legacy listing-create links from %s to the dedicated page", async (path, search) => {
    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: [path as string] }),
      context: { queryClient: new QueryClient() },
    });
    await router.load();
    await vi.waitFor(() => {
      expect(router.state.location.pathname).toBe("/dashboard/post-listing");
      expect(router.state.location.search).toEqual(search);
    });
  });
});

describe("Dashboard posting page", () => {
  it.each([
    ["", {}],
    ["?intent=buy", { intent: "buy" }],
    ["?intent=sell", { intent: "sell" }],
    ["?intent=invalid", {}],
  ])("loads directly with search %s inside the dashboard", async (query, search) => {
    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: [`/dashboard/post-listing${query}`] }),
      context: { queryClient: new QueryClient() },
    });
    await router.load();
    expect(router.state.matches.map((match) => match.routeId)).toEqual([
      rootRouteId,
      "/dashboard",
      "/dashboard/post-listing",
    ]);
    expect(router.state.matches.at(-1)?.status).toBe("success");
    expect(router.state.matches.at(-1)?.search).toEqual(search);
  });

  it("keeps the business profile on its own page", async () => {
    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: ["/dashboard/profile"] }),
      context: { queryClient: new QueryClient() },
    });
    await router.load();
    expect(router.state.location.pathname).toBe("/dashboard/profile");
    expect(router.state.matches.at(-1)?.status).toBe("success");
  });
});
