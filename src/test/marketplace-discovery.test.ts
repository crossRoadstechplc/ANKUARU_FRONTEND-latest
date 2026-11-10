import { afterEach, describe, expect, it, vi } from "vitest";

import { formatPostedAgo, isNewListing } from "@/features/marketplace/lib/commodity-labels";
import {
  DEFAULT_OFFER_SEARCH,
  filterMarketPosts,
  matchesSearch,
  parseOfferSearch,
  serializeOfferSearch,
  sortMarketPosts,
} from "@/features/marketplace/lib/market-post-filters";
import { marketPosts } from "@/test/fixtures/market-posts";

const all = { ...DEFAULT_OFFER_SEARCH, status: "all" as const };

afterEach(() => {
  vi.useRealTimers();
});

describe("marketplace search", () => {
  it("tolerates small typos on longer words", () => {
    expect(matchesSearch("Export Coffee Yirgacheffe Grade 1", "yirgachefe")).toBe(true);
    expect(matchesSearch("Export Coffee Yirgacheffe Grade 1", "yirgacheffe grade")).toBe(true);
    expect(matchesSearch("Export Coffee Sidama", "coffe sidamo")).toBe(true);
    expect(matchesSearch("Export Coffee Sidama", "sesame")).toBe(false);
    expect(matchesSearch("Export Coffee", "no matching commodity")).toBe(false);
  });

  it("matches region display names, not just slugs", () => {
    const results = filterMarketPosts(marketPosts, { ...all, q: "Yirgachefe" });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((post) => post.region === "yirgacheffe")).toBe(true);
  });
});

describe("marketplace sorting", () => {
  it("sorts by price with unpriced listings last", () => {
    const asc = sortMarketPosts(filterMarketPosts(marketPosts, all), "price-asc");
    const prices = asc.map((post) => post.priceAmount);
    const firstUnpriced = prices.findIndex((price) => price == null);
    const priced = prices.slice(0, firstUnpriced) as number[];
    expect(priced).toEqual([...priced].sort((a, b) => a - b));
    expect(prices.slice(firstUnpriced).every((price) => price == null)).toBe(true);

    const desc = sortMarketPosts(filterMarketPosts(marketPosts, all), "price-desc");
    expect(desc[0]!.priceAmount).toBe(Math.max(...priced));
  });

  it("sorts by largest quantity without mutating the input", () => {
    const filtered = filterMarketPosts(marketPosts, all);
    const firstId = filtered[0]!.id;
    const sorted = sortMarketPosts(filtered, "quantity");
    const quantities = sorted.map((post) => post.quantityValue ?? -1);
    expect(quantities).toEqual([...quantities].sort((a, b) => b - a));
    expect(filtered[0]!.id).toBe(firstId);
  });
});

describe("ready to ship filter", () => {
  it("keeps only listings available now and round-trips through the URL", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-27T12:00:00Z"));
    const results = filterMarketPosts(marketPosts, { ...all, ready: "yes" });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((post) => post.availableFrom && post.availableFrom <= "2026-10-27")).toBe(
      true,
    );
    expect(serializeOfferSearch({ ...all, ready: "yes" })).toMatchObject({ ready: "yes" });
    expect(parseOfferSearch({ ready: "yes" }).ready).toBe("yes");
    expect(parseOfferSearch({}).ready).toBe("all");
  });
});

describe("listing freshness", () => {
  const now = new Date("2026-10-27T12:00:00Z").getTime();

  it("formats how long ago a listing was posted", () => {
    expect(formatPostedAgo("2026-10-27T10:00:00Z", now)).toBe("2 hours ago");
    expect(formatPostedAgo("2026-10-26T12:00:00Z", now)).toBe("yesterday");
    expect(formatPostedAgo("2026-10-13T12:00:00Z", now)).toBe("2 weeks ago");
  });

  it("flags listings under 48 hours old as new", () => {
    expect(isNewListing("2026-10-26T00:00:00Z", now)).toBe(true);
    expect(isNewListing("2026-10-24T00:00:00Z", now)).toBe(false);
  });
});
