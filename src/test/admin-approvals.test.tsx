import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ location: { pathname: "/admin", href: "/admin" } }),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

import { AdminModerationPage } from "@/features/admin/pages/admin-moderation-page";
import { QueryWrapper, storeSession } from "@/test/query";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const listing = (id: string, overrides = {}) => ({
  id,
  owner_id: `owner-${id}`,
  reference: `ANK-${id}`,
  intent: "sell",
  category: "coffee",
  product: `Coffee ${id}`,
  quantity: "40 MT",
  price_amount: 5.2,
  price_currency: "USD",
  available_from: null,
  description: "Washed Yirgacheffe",
  image_url: null,
  region: "Sidama",
  grade: "1",
  process: "washed",
  transaction_type: null,
  source: "web",
  source_reference: null,
  status: "Pending Review",
  created_at: "2026-11-01T08:00:00.000Z",
  owner_name: `Trader ${id}`,
  owner_verified: true,
  owner_status: "Active",
  reviewed_by: null,
  review_note: null,
  ...overrides,
});

function stubApi(queue: object[]) {
  const fetch = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.includes("/api/admin/listings?")) return Response.json(queue);
    if (url.endsWith("/approve")) return Response.json({ ...queue[0], status: "Active" });
    if (url.endsWith("/reject")) return Response.json({ ...queue[0], status: "Rejected" });
    return Response.json({}, { status: init?.method ? 500 : 200 });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

describe("Listing approvals", () => {
  it("approves a listing awaiting review", async () => {
    storeSession("me");
    const fetch = stubApi([listing("a")]);
    render(<AdminModerationPage />, { wrapper: QueryWrapper });
    expect(await screen.findByText("Trader a")).toBeVisible();
    expect(screen.getByText("1 to review")).toBeVisible();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Approve Coffee a (ANK-a)" }));
    });
    expect(fetch).toHaveBeenCalledWith(
      "http://localhost:4000/api/admin/listings/a/approve",
      expect.objectContaining({ method: "POST" }),
    );
    expect(await screen.findByText("ANK-a is now live on the market.")).toBeVisible();
  });

  it("rejects only with a reason the trader will see", async () => {
    storeSession("me");
    const fetch = stubApi([listing("a")]);
    render(<AdminModerationPage />, { wrapper: QueryWrapper });
    fireEvent.click(await screen.findByRole("button", { name: "Reject Coffee a (ANK-a)" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByRole("button", { name: "Reject listing" })).toBeDisabled();
    fireEvent.click(dialog.getByRole("button", { name: "Duplicate of another listing." }));
    await act(async () => {
      fireEvent.click(dialog.getByRole("button", { name: "Reject listing" }));
    });
    expect(fetch).toHaveBeenCalledWith(
      "http://localhost:4000/api/admin/listings/a/reject",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ reason: "Duplicate of another listing." }),
      }),
    );
  });

  it("holds back unverified owners and leaves your own listings to colleagues", async () => {
    storeSession("me");
    stubApi([
      listing("a", { owner_verified: false }),
      listing("b", { owner_id: "me", owner_name: "Me" }),
    ]);
    render(<AdminModerationPage />, { wrapper: QueryWrapper });
    expect(await screen.findByRole("button", { name: "Approve Coffee a (ANK-a)" })).toBeDisabled();
    expect(screen.getByText("Not verified or not active")).toBeVisible();
    expect(screen.getByText("Your own listing: another staff member reviews it.")).toBeVisible();
    expect(screen.queryByRole("button", { name: /Approve Coffee b/ })).not.toBeInTheDocument();
  });

  it("says when nothing is waiting", async () => {
    storeSession("me");
    stubApi([]);
    render(<AdminModerationPage />, { wrapper: QueryWrapper });
    expect(await screen.findByText("Nothing to review")).toBeVisible();
  });
});
