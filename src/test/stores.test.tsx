import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
  useRouter: () => ({ history: { canGoBack: () => false, back: vi.fn() } }),
  useLocation: ({ select }: { select: (location: { state: object }) => unknown }) =>
    select({ state: {} }),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

import { useTraderCacheReset } from "@/features/auth/hooks/use-trader-cache-reset";
import { clearSession } from "@/features/auth/lib/session";
import { OfferDetail } from "@/features/marketplace/components/offer-detail";
import { useMarketplaceTheme } from "@/features/marketplace/hooks/use-marketplace-theme";
import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import { useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import { usePreferencesStore } from "@/features/marketplace/stores/preferences-store";
import { marketPosts } from "@/test/fixtures/market-posts";
import { createQueryClient } from "@/shared/api/query-client";
import { queryKeys } from "@/shared/api/query-keys";
import { QueryWrapper, storeSession } from "@/test/query";

afterEach(cleanup);

describe("Persisted client stores", () => {
  it("keeps preferences saved before the stores existed", () => {
    localStorage.setItem("ankuaru-show-prices", "0");
    localStorage.setItem("ankuaru-color-theme", "dark");
    localStorage.setItem("ankuaru-recent-searches", '["Guji", 7]');
    const { result } = renderHook(() => ({ ...useShowPrices(), ...useMarketplaceTheme() }));
    expect(result.current.showPrices).toBe(false);
    expect(result.current.dark).toBe(true);
    expect(document.documentElement.dataset["marketplaceTheme"]).toBe("dark");
    expect(usePreferencesStore.getState().recentSearches).toEqual(["Guji"]);

    act(result.current.toggle);
    expect(JSON.parse(localStorage.getItem("ankuaru-preferences")!).state).toMatchObject({
      showPrices: true,
      theme: "dark",
    });
  });

  it("follows saves and clears made in another tab", () => {
    const { result } = renderHook(useSavedListings);
    expect(result.current.savedIds).toEqual([]);
    const key = "ankuaru-saved-listings";
    act(() => {
      const newValue = JSON.stringify({ state: { savedIds: ["lst_1"] }, version: 0 });
      localStorage.setItem(key, newValue);
      window.dispatchEvent(new StorageEvent("storage", { key, newValue }));
    });
    expect(result.current.savedIds).toEqual(["lst_1"]);
    act(() => {
      localStorage.removeItem(key);
      window.dispatchEvent(new StorageEvent("storage", { key, newValue: null }));
    });
    expect(result.current.savedIds).toEqual([]);
  });

  it("saves from the offer page show everywhere else at once", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json([])),
    );
    const post = marketPosts[0]!;
    const saved = renderHook(useSavedListings);
    render(<OfferDetail post={post} />, { wrapper: QueryWrapper });
    fireEvent.click(screen.getAllByRole("button", { name: /^Save/ })[0]!);
    expect(saved.result.current.savedIds).toEqual([post.id]);
    vi.unstubAllGlobals();
  });
});

describe("Trader-scoped cache", () => {
  it("drops the trader's data on sign-out but keeps the public market", () => {
    storeSession();
    const client = createQueryClient();
    client.setQueryData(queryKeys.me.inquiries, [{ id: "private" }]);
    client.setQueryData(queryKeys.listings.all, []);
    renderHook(() => useTraderCacheReset(client));

    act(clearSession);
    expect(client.getQueryData(queryKeys.me.inquiries)).toBeUndefined();
    expect(client.getQueryData(queryKeys.listings.all)).toEqual([]);
  });
});
