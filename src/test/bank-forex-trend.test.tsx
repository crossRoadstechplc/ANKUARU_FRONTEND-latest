import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { cloneElement, type ReactElement, type ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { BankForexDetail } from "@/features/marketplace/components/simple-home/bank-forex-detail";
import { QueryWrapper } from "@/test/query";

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
  vi.unstubAllGlobals();
});

it("switches real chart types while preserving the selected calendar period", async () => {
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
  render(<BankForexDetail bank="Awash Bank" />, { wrapper: QueryWrapper });
  const trend = await screen.findByRole("region", { name: "Trend" });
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
