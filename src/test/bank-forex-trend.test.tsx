import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { cloneElement, type ReactElement, type ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { BankForexPage } from "@/features/marketplace/pages/bank-forex-page";
import { useSignInModal } from "@/features/auth/stores/sign-in-modal-store";
import { QueryWrapper, storeSession } from "@/test/query";

vi.mock("@/features/marketplace/components/shell/marketplace-shell", () => ({
  MarketplaceShell: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
  useNavigate: () => vi.fn(),
}));

// Give the real chart a size in jsdom, which has no layout engine.
vi.mock("recharts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("recharts")>()),
  ResponsiveContainer: ({ children }: { children: ReactElement }) =>
    cloneElement(children as ReactElement<{ width: number; height: number }>, {
      width: 640,
      height: 240,
    }),
}));

afterEach(() => {
  cleanup();
  useSignInModal.getState().hide();
  vi.unstubAllGlobals();
});

it("switches real chart types while preserving the selected calendar period", async () => {
  storeSession();
  useSignInModal.getState().show();
  const rates = [{ bank: "Awash Bank", buying: 160, selling: 165 }];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      Response.json(
        url.includes("/history")
          ? {
              days: ["2026-11-17", "2026-11-18", "2026-11-23"].map((date) => ({
                date,
                effective_at: `${date}T09:00:00Z`,
                rates,
              })),
            }
          : { snapshot: { effective_at: "2026-11-23T09:00:00Z", rates } },
      ),
    ),
  );
  render(<BankForexPage bank="Awash Bank" />, { wrapper: QueryWrapper });
  const trend = await screen.findByRole("region", { name: "Trend" });
  expect(useSignInModal.getState().open).toBe(false);
  const chart = within(trend);
  expect(chart.getByText("Oct 25, 2026 – Nov 23, 2026")).toBeVisible();
  expect(chart.getByRole("button", { name: "1Y" })).toBeVisible();
  fireEvent.click(chart.getByRole("button", { name: "7D" }));
  expect(chart.getByText("Nov 17, 2026 – Nov 23, 2026")).toBeVisible();

  for (const [label, selector] of [
    ["Area", ".recharts-area"],
    ["Bar", ".recharts-bar"],
    ["Line", ".recharts-line"],
  ]) {
    fireEvent.click(chart.getByRole("button", { name: label! }));
    expect(chart.getByRole("button", { name: label! })).toHaveAttribute("aria-pressed", "true");
    expect(trend.querySelectorAll(selector!)).toHaveLength(2);
    expect(chart.getByRole("button", { name: "7D" })).toHaveAttribute("aria-pressed", "true");
  }

  fireEvent.click(chart.getByRole("button", { name: "90D" }));
  expect(chart.getByText("Aug 26, 2026 – Nov 23, 2026")).toBeVisible();
  fireEvent.click(chart.getByRole("button", { name: "1Y" }));
  expect(chart.getByText("Nov 24, 2025 – Nov 23, 2026")).toBeVisible();
});

it.each([false, true])(
  "opens the blurred forex preview with an existing login prompt: %s",
  async (loginOpen) => {
    if (loginOpen) useSignInModal.getState().show();
    const fetcher = vi.fn(async (_url: string) =>
      Response.json({
        snapshot: {
          effective_at: "2026-12-10T09:00:00Z",
          rates: [
            { bank: "Awash Bank", buying: 160, selling: 165 },
            { bank: "Dashen Bank", buying: 161, selling: 166 },
          ],
        },
      }),
    );
    vi.stubGlobal("fetch", fetcher);
    render(<BankForexPage bank="Awash Bank" />, { wrapper: QueryWrapper });

    const latest = await screen.findByRole("region", { name: "Latest rates" });
    expect(await within(latest).findByText("160.00")).toBeVisible();
    expect(within(latest).getByRole("heading", { name: "Awash Bank" })).toBeVisible();
    const table = screen.getByRole("table");
    expect(within(table).getByText("Awash").closest("tr")).not.toHaveClass("blur-[6px]");
    expect(within(table).getByText("Dashen").closest("tr")).toHaveClass("blur-[6px]");
    expect(useSignInModal.getState().open).toBe(false);
    expect(fetcher.mock.calls.every(([url]) => !String(url).includes("/history"))).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Sign in to view history" }));
    expect(useSignInModal.getState().open).toBe(true);
  },
);
