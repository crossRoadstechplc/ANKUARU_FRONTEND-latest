import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function loadWithFlag(value: string | undefined) {
  vi.resetModules();
  if (value !== undefined) vi.stubEnv("VITE_DEMO_DATA", value);
  const [posts, dashboard, cleanup] = await Promise.all([
    import("@/features/marketplace/data/market-posts"),
    import("@/features/dashboard/data/dashboard"),
    import("@/shared/lib/clear-demo-data"),
  ]);
  return { ...posts, ...dashboard, ...cleanup };
}

describe("Sample data flag", () => {
  it("loads clearly marked sample records when VITE_DEMO_DATA=true", async () => {
    const data = await loadWithFlag("true");
    expect(data.marketPosts.length).toBeGreaterThan(0);
    for (const records of [data.marketPosts, data.userIois, data.adminUsers, data.adminListings]) {
      expect(records.every((record) => record.id.startsWith("demo-"))).toBe(true);
    }
    expect(data.adminKpis.traders).toBe(data.adminUsers.length);
    expect(data.isDemoListingId("demo-post-01")).toBe(false);
  });

  it("stays empty and treats sample saves as stale for any other value", async () => {
    const data = await loadWithFlag("false");
    expect(data.marketPosts).toEqual([]);
    expect(data.adminKpis.traders).toBe(0);
    expect(data.isDemoListingId("demo-post-01")).toBe(true);
  });
});
