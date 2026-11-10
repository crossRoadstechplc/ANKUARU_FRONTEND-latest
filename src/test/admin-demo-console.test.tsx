import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ navigate: vi.fn(), pathname: "/admin/analytics" }));

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to,
    search: _s,
    params,
    ...props
  }: {
    children: ReactNode;
    to: string;
    search?: unknown;
    params?: Record<string, string>;
  }) => (
    <a href={to.replace(/\$(\w+)/g, (_, key: string) => params?.[key] ?? key)} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => router.navigate,
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ location: { pathname: router.pathname, href: router.pathname } }),
}));

import { useDemoStore } from "@/features/admin/demo/demo-store";
import { OverallAnalyticsPage } from "@/features/admin/pages/analytics/overall-analytics-page";
import { CommodityAnalyticsPage } from "@/features/admin/pages/analytics/commodity-analytics-page";
import { UsersNewsAnalyticsPage } from "@/features/admin/pages/analytics/users-news-analytics-page";
import { PostStatisticsPage } from "@/features/admin/pages/content/post-statistics-page";
import { ResourceFormPage, ResourcesPage } from "@/features/admin/pages/content/resource-pages";
import { OfferFormPage } from "@/features/admin/pages/offers/offer-form-page";
import { OffersListPage } from "@/features/admin/pages/offers/offers-list-page";
import { ProductPricesPage } from "@/features/admin/pages/products/product-prices-page";
import { ProductsPage } from "@/features/admin/pages/products/products-page";
import { PropertiesPage } from "@/features/admin/pages/products/properties-page";
import { PropertyValuesPage } from "@/features/admin/pages/products/property-values-page";
import {
  PostTrendPage,
  PowerBiPage,
  ViewTrendPage,
} from "@/features/admin/pages/trends/activity-trend-pages";
import { TrendOffersPage } from "@/features/admin/pages/trends/trend-offers-page";
import { ValueCalculatorPage } from "@/features/admin/pages/trends/value-calculator-page";
import { ValueTrendPage } from "@/features/admin/pages/trends/value-trend-page";
import { AdminSidebar } from "@/features/admin/components/shell/admin-sidebar";
import { QueryWrapper, storeSession } from "@/test/query";
import { TooltipProvider } from "@/shared/components/ui/tooltip";

beforeEach(() => {
  class Observer {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", Observer);
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  useDemoStore.getState().resetDemo();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const pages: [string, ComponentType][] = [
  ["Analytics · Overall", OverallAnalyticsPage],
  ["Analytics · Main Commodity: Coffee", () => <CommodityAnalyticsPage section="coffee" />],
  ["Analytics · Oil Seed: Oil Seeds", () => <CommodityAnalyticsPage section="oil-seed" />],
  ["Analytics · User And News", UsersNewsAnalyticsPage],
  ["List Offer", () => <OffersListPage />],
  ["Post Offer", () => <OfferFormPage intent="sell" />],
  ["Post Inquiry", () => <OfferFormPage intent="buy" />],
  ["Post Statistics", PostStatisticsPage],
  ["Create Resource Post", () => <ResourceFormPage />],
  ["Preview Resource", ResourcesPage],
  ["Products", ProductsPage],
  ["Properties", PropertiesPage],
  ["Property values", PropertyValuesPage],
  ["Product prices", ProductPricesPage],
  ["Product Value Calculator", ValueCalculatorPage],
  ["List of Offers", TrendOffersPage],
  ["Value Trend", ValueTrendPage],
  ["View Trend", ViewTrendPage],
  ["Post Trend", PostTrendPage],
  ["Power BI Reports", PowerBiPage],
];

describe("Admin demo screens", () => {
  it.each(pages)("%s renders on demo data", (title, Page) => {
    render(<Page />, { wrapper: QueryWrapper });
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: (name) => name.includes(title),
      }),
    ).toBeVisible();
    expect(screen.getByText("Demo data")).toBeVisible();
  });

  it("adds a product, which offers can then use", () => {
    render(<ProductsPage />, { wrapper: QueryWrapper });
    expect(screen.queryByLabelText("Name (English)")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "New product" }));
    fireEvent.change(screen.getByLabelText("Commodity"), { target: { value: "grains-cereals" } });
    fireEvent.change(screen.getByLabelText("Name (English)"), { target: { value: "Barley" } });
    fireEvent.click(screen.getByRole("button", { name: "Add product" }));
    expect(screen.getByText("Barley added to Grains and Cereals.")).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "New product" }));
    fireEvent.change(screen.getByLabelText("Commodity"), { target: { value: "grains-cereals" } });
    fireEvent.change(screen.getByLabelText("Name (English)"), { target: { value: "barley" } });
    fireEvent.click(screen.getByRole("button", { name: "Add product" }));
    expect(screen.getByText("This commodity already has a product with that name.")).toBeVisible();
    cleanup();

    render(<OfferFormPage intent="sell" />, { wrapper: QueryWrapper });
    fireEvent.change(screen.getByLabelText("Commodity"), { target: { value: "grains-cereals" } });
    expect(
      within(screen.getByLabelText("Product")).getByRole("option", { name: "Barley" }),
    ).toBeInTheDocument();
  });

  it("posts an offer and lists it first", () => {
    render(<OfferFormPage intent="buy" />, { wrapper: QueryWrapper });
    fireEvent.click(screen.getByRole("button", { name: "Post inquiry" }));
    expect(screen.getByText("Choose a commodity.")).toBeVisible();
    fireEvent.change(screen.getByLabelText("Commodity"), { target: { value: "coffee" } });
    fireEvent.change(screen.getByLabelText("Product"), { target: { value: "export-coffee" } });
    fireEvent.change(screen.getByLabelText("Quantity (Quintal)"), { target: { value: "120" } });
    fireEvent.change(screen.getByLabelText("Region"), { target: { value: "Sidama" } });
    fireEvent.change(screen.getByLabelText("Buyer"), { target: { value: "Hamburg Roasters" } });
    fireEvent.click(screen.getByRole("button", { name: "Post inquiry" }));
    expect(screen.getByText(/posted for Export Coffee/)).toBeVisible();
    expect(useDemoStore.getState().offers[0]).toMatchObject({
      intent: "buy",
      trader: "Hamburg Roasters",
      quantity: 120,
    });
  });

  it("approves and deletes offers from the list", () => {
    const pending = useDemoStore
      .getState()
      .offers.find((offer) => offer.status === "Pending Review")!;
    render(<OffersListPage />, { wrapper: QueryWrapper });
    fireEvent.change(screen.getByLabelText("Search offers"), {
      target: { value: pending.reference },
    });
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(screen.getByText(`${pending.reference} is now Active.`)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: `Delete ${pending.reference}` }));
    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete" }),
    );
    expect(useDemoStore.getState().offers.some((offer) => offer.id === pending.id)).toBe(false);
  });

  it("adds property values without duplicates", () => {
    render(<PropertyValuesPage />, { wrapper: QueryWrapper });
    expect(screen.queryByLabelText("Value")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "New value" }));
    fireEvent.change(screen.getByLabelText("Value"), { target: { value: "Grade 1" } });
    fireEvent.click(screen.getByRole("button", { name: "Add value" }));
    expect(screen.getByText('Grade already has "Grade 1".')).toBeVisible();
    fireEvent.change(screen.getByLabelText("Value"), { target: { value: "Specialty" } });
    fireEvent.click(screen.getByRole("button", { name: "Add value" }));
    expect(screen.getByText('"Specialty" added to Grade.')).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("estimates a lot's value from the market price", () => {
    render(<ValueCalculatorPage />, { wrapper: QueryWrapper });
    const market = screen.getByText("Latest market price").nextElementSibling!.textContent!;
    expect(market).toMatch(/ETB/);
    fireEvent.change(screen.getByLabelText(/^Quantity/), { target: { value: "2" } });
    const perUnit = Number(market.replace(/[^\d.]/g, ""));
    expect(
      screen.getByText(
        `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(perUnit * 2)} ETB`,
      ),
    ).toBeVisible();
  });

  it("publishes a resource and shows it in the preview list", async () => {
    render(<ResourceFormPage />, { wrapper: QueryWrapper });
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Teff export rules" } });
    fireEvent.change(screen.getByLabelText("Summary"), {
      target: { value: "What exporters need to know." },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    });
    expect(router.navigate).toHaveBeenCalledWith({ to: "/admin/content/resources" });
    expect(useDemoStore.getState().resources[0]).toMatchObject({
      title: "Teff export rules",
      status: "Published",
    });
  });
});

describe("Admin menu", () => {
  it("keeps People & access to Users, KYC, and Roles & permissions", async () => {
    storeSession("me");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          id: "me",
          role: "super_admin",
          permissions: [
            "console.view",
            "moderation.manage",
            "kyc.review",
            "content.manage",
            "users.manage",
            "catalog.manage",
            "settings.manage",
            "settings.sensitive",
            "staff.manage",
          ],
        }),
      ),
    );
    router.pathname = "/admin/users";
    render(
      <TooltipProvider>
        <AdminSidebar />
      </TooltipProvider>,
      { wrapper: QueryWrapper },
    );
    const nav = screen.getByRole("navigation", { name: "Admin" });
    await within(nav).findByRole("button", { name: "People & access" });
    expect(within(nav).getByRole("link", { name: "Users" })).toBeVisible();
    expect(within(nav).getByRole("link", { name: "KYC" })).toBeVisible();
    expect(within(nav).getByRole("link", { name: "Roles & permissions" })).toBeVisible();
    expect(within(nav).getByRole("button", { name: "People & access" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    for (const hidden of ["Analytics", "Listings", "Market trends"]) {
      expect(within(nav).queryByText(hidden, { exact: true })).not.toBeInTheDocument();
    }
  });
});
