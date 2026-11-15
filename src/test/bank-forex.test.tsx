import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HomeBankForex } from "@/features/marketplace/components/simple-home/home-bank-forex";
import { QueryWrapper } from "@/test/query";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const snapshot = {
  effective_at: "2020-09-25T09:00:00Z",
  synced_at: "2026-11-14T09:00:00Z",
  source: "ANKUARU",
  rates: [
    { bank: "Awash Bank", buying: 160.81, selling: 164.02 },
    { bank: "Other Bank", buying: null, selling: null },
  ],
};

describe("Daily Banks’ Forex Rates", () => {
  it("shows the original date for old rates and filters banks", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ base_currency: "USD", quote_currency: "ETB", snapshot })),
    );
    render(<HomeBankForex />, { wrapper: QueryWrapper });
    expect(screen.getByRole("status")).toHaveTextContent("Loading bank forex rates");
    expect(await screen.findByRole("table")).toHaveTextContent("160.8100");
    expect(screen.getByText(/Latest available rates/)).toHaveTextContent("Sep 25, 2020");
    expect(screen.getByText(/Today’s rates have not been published/)).toBeVisible();
    expect(screen.getAllByText("—")).toHaveLength(2);
    fireEvent.change(screen.getByRole("textbox", { name: "Search banks" }), {
      target: { value: "awash" },
    });
    expect(screen.queryByText("Other Bank")).not.toBeInTheDocument();
    expect(screen.getByText("Awash Bank")).toBeVisible();
    fireEvent.change(screen.getByRole("textbox", { name: "Search banks" }), {
      target: { value: "missing" },
    });
    expect(screen.getByText("No banks match your search.")).toBeVisible();
  });

  it("retains the last rates if a refresh fails", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ base_currency: "USD", quote_currency: "ETB", snapshot }),
      )
      .mockResolvedValue(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetcher);
    render(<HomeBankForex />, { wrapper: QueryWrapper });
    await screen.findByRole("table");
    fireEvent.click(screen.getByRole("button", { name: "Refresh rates" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Showing the last available rates");
    expect(screen.getByText("160.8100")).toBeVisible();
  });

  it("shows an empty state without sample rates", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ base_currency: "USD", quote_currency: "ETB", snapshot: null }),
      ),
    );
    render(<HomeBankForex />, { wrapper: QueryWrapper });
    expect(
      await screen.findByText("Bank forex rates will appear here when published."),
    ).toBeVisible();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
