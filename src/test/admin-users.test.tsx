import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), navigate: vi.fn(), search: {} }));

vi.mock("@tanstack/react-router", () => ({
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ location: { pathname: "/admin", href: "/admin" } }),
  getRouteApi: () => ({ useSearch: () => router.search, useNavigate: () => router.navigate }),
  useRouter: () => ({ history: { push: router.push } }),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

import { AdminLoginPage } from "@/features/admin/pages/admin-login-page";
import { AdminUsersPage } from "@/features/admin/pages/admin-users-page";
import { LoginPage } from "@/features/auth/pages/login-page";
import { readSession } from "@/features/auth/lib/session";
import { QueryWrapper, storeSession } from "@/test/query";

const account = (id: string, overrides = {}) => ({
  id,
  email: `${id}@example.com`,
  display_name: `Trader ${id}`,
  role: "both",
  account_role: "user",
  verified: false,
  status: "Active",
  created_at: "2026-11-01T08:00:00.000Z",
  active_listings: 0,
  last_sign_in_at: null,
  ...overrides,
});

beforeEach(() => {
  router.push.mockClear();
  router.navigate.mockClear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function signInResponse(accountRole: "user" | "super_admin") {
  return Response.json({
    user: { ...account("me"), account_role: accountRole },
    access_token: "a".repeat(43),
    expires_at: new Date(Date.now() + 60_000).toISOString(),
  });
}

async function submitAdminSignIn() {
  render(<AdminLoginPage />);
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "me@example.com" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "a-long-password" } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("Admin sign in", () => {
  it("opens the workspace for administrators", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => signInResponse("super_admin")),
    );
    await submitAdminSignIn();
    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith("/admin"));
    expect(readSession()?.user.account_role).toBe("super_admin");
  });

  it("refuses trader accounts and leaves no session behind", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => signInResponse("user")),
    );
    await submitAdminSignIn();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This account does not have admin access.",
    );
    expect(readSession()).toBeNull();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("refuses admin accounts on the trader sign-in page", async () => {
    const fetch = vi.fn(async (url: string) =>
      url.endsWith("/api/auth/login")
        ? signInResponse("super_admin")
        : new Response(null, { status: 204 }),
    );
    vi.stubGlobal("fetch", fetch);
    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "me@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "a-long-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Admin accounts must sign in through the admin portal.",
    );
    expect(readSession()).toBeNull();
    expect(router.push).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

const ALL_PERMISSIONS = [
  "console.view",
  "moderation.manage",
  "kyc.review",
  "content.manage",
  "users.manage",
  "settings.manage",
  "settings.sensitive",
  "staff.manage",
];
const PLATFORM_ADMIN_PERMISSIONS = ALL_PERMISSIONS.slice(0, 6);

describe("User management", () => {
  function stubApi(
    users: object[],
    access = { role: "super_admin", permissions: ALL_PERMISSIONS },
  ) {
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/api/admin/access")) return Response.json({ id: "me", ...access });
      if (url.includes("/api/admin/users")) return Response.json(users);
      if (url.endsWith("/api/admin/admins") && init?.method === "POST") {
        const body = JSON.parse(String(init.body)) as {
          email?: string;
          user_id?: string;
          role?: string;
        };
        if (body.email === "nobody@example.com") {
          return Response.json(
            { error: "account_not_found", message: "No account matches." },
            { status: 404 },
          );
        }
        return Response.json(account(body.user_id ?? "new", { account_role: body.role }));
      }
      return Response.json({}, { status: 500 });
    });
    vi.stubGlobal("fetch", fetch);
    return fetch;
  }

  const openActions = (name: string) => {
    fireEvent.keyDown(screen.getByRole("button", { name: `Actions for ${name}` }), {
      key: "Enter",
    });
    return screen.getByRole("menu");
  };

  it("lists accounts and keeps staff from changing their own role or suspending themselves", async () => {
    storeSession("me");
    stubApi([account("ops"), account("me", { account_role: "super_admin" })]);
    render(<AdminUsersPage />, { wrapper: QueryWrapper });
    expect(screen.getByText("Loading users")).toBeInTheDocument();
    expect(await screen.findByText("Trader ops")).toBeVisible();
    expect(screen.getByText("(you)")).toBeVisible();

    const table = within(screen.getByRole("table", { name: "Accounts" }));
    expect(table.getByText("Super Admin")).toBeVisible();
    expect(table.getAllByRole("row")[1]).toHaveTextContent("Trader ops");
    act(() => fireEvent.click(table.getByRole("button", { name: "Sort by display_name" })));
    expect(table.getAllByRole("row")[1]).toHaveTextContent("Trader me");
    expect(table.getByRole("columnheader", { name: "Account" })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
    const own = within(openActions("Trader me"));
    expect(own.queryByText(/Suspend|Staff role/)).not.toBeInTheDocument();
    expect(own.getByText("Mark as verified")).toBeVisible();
  });

  it("asks before giving someone a staff role, then grants it", async () => {
    storeSession("me");
    const fetch = stubApi([account("me", { account_role: "super_admin" }), account("ops")]);
    render(<AdminUsersPage />, { wrapper: QueryWrapper });
    await screen.findByRole("button", { name: "Add team member" });

    const menu = within(openActions("Trader ops"));
    fireEvent.keyDown(menu.getByText("Staff role"), { key: "ArrowRight" });
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Moderator" }));
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent("Make Trader ops a Moderator?");
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: "Make Moderator" }));
    });
    await vi.waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        "http://localhost:4000/api/admin/admins",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ user_id: "ops", role: "moderator" }),
        }),
      ),
    );
  });

  it("adds a staff member by email with a role, and explains when no account matches", async () => {
    storeSession("me");
    stubApi([account("me", { account_role: "super_admin" })]);
    render(<AdminUsersPage />, { wrapper: QueryWrapper });
    fireEvent.click(await screen.findByRole("button", { name: "Add team member" }));
    const dialog = screen.getByRole("dialog");
    const email = within(dialog).getByLabelText("Account email");

    fireEvent.click(within(dialog).getByRole("button", { name: "Add as Moderator" }));
    expect(await within(dialog).findByText("Enter the account's email address.")).toBeVisible();

    fireEvent.change(email, { target: { value: "nobody@example.com" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Add as Moderator" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("No account matches.");

    fireEvent.change(within(dialog).getByRole("combobox", { name: "Staff role" }), {
      target: { value: "content_manager" },
    });
    fireEvent.change(email, { target: { value: "new@example.com" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Add as Content Manager" }));
    expect(await screen.findByText("Trader new is now a Content Manager.")).toBeVisible();
  });

  it("lets platform admins manage traders but not staff roles or staff accounts", async () => {
    storeSession("me");
    stubApi(
      [
        account("me", { account_role: "platform_admin" }),
        account("root", { account_role: "super_admin" }),
        account("ops"),
      ],
      { role: "platform_admin", permissions: PLATFORM_ADMIN_PERMISSIONS },
    );
    render(<AdminUsersPage />, { wrapper: QueryWrapper });
    await screen.findByText("Trader ops");
    await vi.waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/admin/access"),
        expect.anything(),
      ),
    );
    expect(screen.queryByRole("button", { name: "Add team member" })).not.toBeInTheDocument();

    const trader = within(openActions("Trader ops"));
    expect(trader.queryByText("Staff role")).not.toBeInTheDocument();
    expect(trader.getByText("Suspend account")).toBeVisible();
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });

    const root = within(openActions("Trader root"));
    expect(root.getByText("Only a super admin can change staff accounts")).toBeVisible();
    expect(root.queryByText(/Suspend|Mark as verified/)).not.toBeInTheDocument();
  });
});
