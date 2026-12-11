import { cleanup, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HomeBankForex } from "@/features/marketplace/components/simple-home/home-bank-forex";
import { QueryWrapper } from "@/test/query";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    params,
    ...props
  }: ComponentProps<"a"> & {
    to: string;
    params?: { bank: string };
  }) => <a href={to.replace("$bank", params?.bank ?? "")} {...props} />,
}));

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Homepage forex carousel for visitors", () => {
  it("shows all quotes, averages and changes without blur or a sign-in prompt", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        base_currency: "USD",
        quote_currency: "ETB",
        previous: {
          effective_at: "2026-12-09T09:00:00Z",
          rates: Array.from({ length: 4 }, (_, index) => ({
            bank: `Bank ${index + 1}`,
            buying: 159 + index,
            selling: 163 + index,
          })),
        },
        snapshot: {
          effective_at: "2026-12-10T09:00:00Z",
          rates: Array.from({ length: 4 }, (_, index) => ({
            bank: `Bank ${index + 1}`,
            buying: 160 + index,
            selling: 165 + index,
          })),
        },
      }),
    );
    vi.stubGlobal("fetch", fetcher);
    render(<HomeBankForex />, { wrapper: QueryWrapper });
    expect(await screen.findByText("160.00")).toBeVisible();
    expect(screen.getByText("163.00")).toBeVisible();
    expect(screen.getByText("161.50")).toBeVisible();
    expect(screen.getByText("166.50")).toBeVisible();
    expect(screen.getAllByText("+1.00")).toHaveLength(5);
    expect(screen.getAllByText("+2.00")).toHaveLength(5);
    expect(screen.getByText("168.00")).toBeVisible();
    expect(screen.getByText("Dec 10, 2026")).toBeVisible();
    expect(screen.getByRole("region", { name: "Bank exchange rates" })).toHaveAttribute(
      "aria-roledescription",
      "carousel",
    );
    expect(screen.getAllByRole("article")).toHaveLength(4);
    expect(screen.getByRole("button", { name: "Next slide" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous slide" })).toBeInTheDocument();
    expect(screen.queryByText(/Sign in to view/)).not.toBeInTheDocument();
    expect(document.querySelector('[class*="blur"]')).toBeNull();
    expect(fetcher).toHaveBeenCalledWith(expect.stringContaining("/api/catalog/forex/latest"));
  });

  it("does not invent rates when none have been published", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ snapshot: null })),
    );
    render(<HomeBankForex />, { wrapper: QueryWrapper });
    expect(await screen.findByText("No rates published yet.")).toBeVisible();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });
});
