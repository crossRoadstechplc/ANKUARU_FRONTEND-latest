import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ pathname: "/admin", navigate: vi.fn() }));

vi.mock("@tanstack/react-router", () => ({
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ location: { pathname: router.pathname, href: router.pathname } }),
  useNavigate: () => router.navigate,
  Link: ({ children, to, ...props }: { children: ReactNode; to: string }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

import { AdminShell } from "@/features/admin/components/shell/admin-shell";
import { AdminOverviewPage } from "@/features/admin/pages/admin-overview-page";
import { useAdminUiStore } from "@/features/admin/stores/admin-ui-store";
import { QueryWrapper, storeSession } from "@/test/query";
import { analyticsFixture, trendsFixture } from "@/test/fixtures/admin-analytics";

const admin = {
  id: "me",
  email: "me@example.com",
  display_name: "Abebe Kebede",
  role: "both" as const,
  account_role: "super_admin" as const,
  verified: true,
  status: "Active" as const,
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const ALL_PERMISSIONS = [
  "console.view",
  "moderation.manage",
  "kyc.review",
  "content.manage",
  "users.manage",
  "catalog.manage",
  "settings.manage",
  "settings.sensitive",
  "staff.manage",
];
const MODERATOR = {
  role: "moderator",
  permissions: ["console.view", "moderation.manage", "kyc.review"],
};

function stubConsoleApi(access = { role: "super_admin", permissions: ALL_PERMISSIONS }) {
  const fetch = vi.fn(async (url: string) => {
    if (url.includes("/api/admin/analytics?")) return Response.json(analyticsFixture());
    if (url.includes("/api/admin/trends?")) return Response.json(trendsFixture());
    if (url.endsWith("/api/admin/access")) return Response.json({ id: "me", ...access });
    if (url.endsWith("/api/admin/overview")) {
      return Response.json({
        traders: 1234,
        active_listings: 42,
        pending_review: 3,
        flagged: 0,
        open_inquiries: 7,
        pending_verifications: 2,
      });
    }
    if (url.endsWith("/api/health")) return Response.json({ status: "up", database: "up" });
    return Response.json([]);
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

describe("Admin console shell", () => {
  it("shows only Users, KYC and Roles & permissions in People & access", async () => {
    storeSession("me");
    stubConsoleApi();
    router.pathname = "/admin/users";
    render(
      <AdminShell user={admin} onSignOut={vi.fn()}>
        <p>Page</p>
      </AdminShell>,
      { wrapper: QueryWrapper },
    );
    const nav = screen.getByRole("navigation", { name: "Admin" });
    expect(await within(nav).findByRole("link", { name: "Dashboard" })).toBeVisible();
    expect(await within(nav).findByRole("button", { name: "People & access" })).toBeVisible();
    expect(within(nav).getByRole("link", { name: "Users" })).toBeVisible();
    expect(within(nav).getByRole("link", { name: /^KYC/ })).toBeVisible();
    expect(within(nav).getByRole("link", { name: "Roles & permissions" })).toBeVisible();
    expect(within(nav).getByRole("link", { name: "Settings" })).toBeVisible();
    expect(
      screen.queryByRole("navigation", { name: "People & access pages" }),
    ).not.toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "Catalog" })).toBeVisible();
    for (const section of ["Analytics", "Listings"]) {
      expect(within(nav).getByRole("button", { name: new RegExp(`^${section}`) })).toBeVisible();
    }
    expect(within(nav).queryByText("Market trends", { exact: true })).not.toBeInTheDocument();
  });

  it("shows a moderator only the sections their role allows", async () => {
    storeSession("me");
    stubConsoleApi(MODERATOR);
    router.pathname = "/admin";
    render(
      <AdminShell user={{ ...admin, account_role: "moderator" }} onSignOut={vi.fn()}>
        <p>Page</p>
      </AdminShell>,
      { wrapper: QueryWrapper },
    );
    const nav = screen.getByRole("navigation", { name: "Admin" });
    expect(await within(nav).findByRole("link", { name: /^KYC/ })).toBeVisible();
    expect(within(nav).queryByRole("link", { name: "Settings" })).not.toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "Analytics" })).toBeVisible();
    expect(within(nav).queryByRole("button", { name: "Catalog" })).not.toBeInTheDocument();
  });

  it("remembers a collapsed sidebar and opens the page menu with Ctrl+K", async () => {
    storeSession("me");
    stubConsoleApi();
    // The command menu measures its list; jsdom has no layout.
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    Element.prototype.scrollIntoView ??= () => {};
    router.pathname = "/admin";
    render(
      <AdminShell user={admin} onSignOut={vi.fn()}>
        <p>Page</p>
      </AdminShell>,
      { wrapper: QueryWrapper },
    );
    fireEvent.click(screen.getByRole("button", { name: "Toggle sidebar" }));
    expect(useAdminUiStore.getState().sidebarCollapsed).toBe(true);
    expect(JSON.parse(localStorage.getItem("ankuaru-admin-ui")!).state.sidebarCollapsed).toBe(true);

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
    });
    const menu = await screen.findByRole("dialog");
    expect((await within(menu).findAllByText("KYC"))[0]).toBeVisible();
    expect(within(menu).queryByText("Moderation")).not.toBeInTheDocument();
  });
});

describe("Admin dashboard", () => {
  it("shows live marketplace totals, review queues and useful shortcuts", async () => {
    storeSession("me");
    stubConsoleApi();
    render(<AdminOverviewPage />, { wrapper: QueryWrapper });
    expect(
      screen.getByRole("heading", { level: 1, name: /Overview: (Good|Welcome)/ }),
    ).toBeVisible();
    expect((await screen.findAllByText("1,234"))[0]).toBeVisible();
    expect(screen.getByText("Active listings")).toBeVisible();
    expect(screen.getByText("Waiting for approval")).toBeVisible();
    expect(screen.getByText("Open RFQs")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Recent listings" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Verification requests" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Quick actions" })).not.toBeInTheDocument();
  });
});
