import { QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
  useRouter: () => ({ history: { canGoBack: () => false, back: vi.fn() } }),
  useLocation: ({ select }: { select: (location: { state: object }) => unknown }) =>
    select({ state: {} }),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

import { OfferResults } from "@/features/marketplace/components/browse/offer-results";
import { OfferDetail } from "@/features/marketplace/components/offer-detail";
import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";
import { createQueryClient } from "@/shared/api/query-client";
import { queryKeys } from "@/shared/api/query-keys";
import { marketPosts } from "@/test/fixtures/market-posts";
import { QueryWrapper, storeSession } from "@/test/query";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const results = {
  marketEmpty: false,
  intent: "all" as const,
  posts: marketPosts,
  shown: marketPosts.slice(0, 2),
  pageSize: 8,
  listView: false,
  showPrices: true,
  onReset: vi.fn(),
  onShowMore: vi.fn(),
};

describe("Listing loading states", () => {
  it("shows card placeholders on the first load only, announced once", () => {
    const { rerender, container } = render(
      <OfferResults {...results} status="pending" refreshing={false} />,
      { wrapper: QueryWrapper },
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading listings");
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status").children).toHaveLength(1 + 8);
    // Placeholders are hidden from assistive tech and still when motion is reduced.
    const block = container.querySelector(".animate-pulse")!;
    expect(block).toHaveAttribute("aria-hidden");
    expect(block).toHaveClass("motion-reduce:animate-none");

    rerender(<OfferResults {...results} status="success" refreshing />);
    expect(screen.queryByText("Loading listings")).not.toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(screen.getAllByRole("article")[0]!.parentElement).toHaveAttribute("aria-busy", "true");
  });

  it("keeps loaded listings when a background refetch fails", async () => {
    const client = createQueryClient();
    client.setDefaultOptions({ queries: { retry: false } });
    client.setQueryData(queryKeys.listings.all, marketPosts);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const { result } = renderHook(useMarketPosts, {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });
    await act(() => client.refetchQueries({ queryKey: queryKeys.listings.all }));
    await waitFor(() => expect(client.getQueryState(queryKeys.listings.all)?.status).toBe("error"));
    expect(result.current.posts).toEqual(marketPosts);
    expect(result.current.error).toBeNull();
  });
});

describe("Lazy inquiry form", () => {
  it("loads when a signed-in trader contacts the seller", async () => {
    storeSession();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json([])),
    );
    render(<OfferDetail post={marketPosts[0]!} />, { wrapper: QueryWrapper });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: /Contact|Request quote|quotation/ })[0]!);
    expect(await screen.findByRole("dialog")).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Message" })).toBeVisible();
  });
});
