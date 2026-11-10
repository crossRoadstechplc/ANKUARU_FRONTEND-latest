import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { clearDemoData } from "@/shared/lib/clear-demo-data";
import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import { marketPosts } from "@/features/marketplace/data/market-posts";
import { coffeeLots } from "@/features/marketplace/data/coffee-lots";
import { suppliers } from "@/features/marketplace/data/suppliers";
import { rfqs } from "@/features/marketplace/data/rfqs";
import { marketInsights, newsItems } from "@/features/marketplace/data/news";
import {
  adminActivity,
  adminInquiries,
  adminListings,
  adminUsers,
  userActivity,
  userIois,
} from "@/features/dashboard/data/dashboard";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("Demo data retirement", () => {
  it("ships no fabricated marketplace or dashboard records", () => {
    for (const records of [
      marketPosts,
      coffeeLots,
      suppliers,
      rfqs,
      marketInsights,
      newsItems,
      adminActivity,
      adminInquiries,
      adminListings,
      adminUsers,
      userActivity,
      userIois,
    ]) {
      expect(records).toEqual([]);
    }
  });

  it("clears cached admin records and demo saves while preserving user data", () => {
    for (const key of ["users", "listings", "inquiries"]) {
      localStorage.setItem(`ankuaru-admin-${key}`, JSON.stringify([{ id: "old-demo" }]));
    }
    localStorage.setItem(
      "ankuaru-saved-listings",
      JSON.stringify([
        "post_001",
        "post_010",
        "sample-coffee",
        "real-listing",
        "post_1790000000000",
      ]),
    );
    localStorage.setItem("ankuaru-ioi-draft", '{"quantity":"25 MT"}');
    localStorage.setItem("ankuaru-recent-searches", '["coffee"]');
    clearDemoData();
    clearDemoData();
    expect(renderHook(useSavedListings).result.current.savedIds).toEqual([
      "real-listing",
      "post_1790000000000",
    ]);
    for (const key of ["users", "listings", "inquiries"]) {
      expect(localStorage.getItem(`ankuaru-admin-${key}`)).toBeNull();
    }
    expect(localStorage.getItem("ankuaru-ioi-draft")).toBe('{"quantity":"25 MT"}');
    expect(localStorage.getItem("ankuaru-recent-searches")).toBe('["coffee"]');
  });

  it("never restores demo saves before the root cleanup runs", () => {
    localStorage.setItem("ankuaru-saved-listings", '["sample-teff", "post_002", "real-listing"]');
    const { result } = renderHook(useSavedListings);
    expect(result.current.savedIds).toEqual(["real-listing"]);
  });

  it("tolerates malformed storage", () => {
    localStorage.setItem("ankuaru-saved-listings", "broken-json");
    expect(clearDemoData).not.toThrow();
    expect(renderHook(useSavedListings).result.current.savedIds).toEqual([]);
  });
});
