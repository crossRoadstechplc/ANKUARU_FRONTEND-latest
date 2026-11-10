import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ location: { pathname: "/admin", href: "/admin" } }),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

import { AdminRolesPage } from "@/features/admin/pages/admin-roles-page";
import { QueryWrapper, storeSession } from "@/test/query";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const permission = (key: string, label: string, group: string, reserved = false) => ({
  key,
  label,
  description: "",
  group,
  reserved,
});

const permissions = [
  permission("console.view", "Open the admin console", "General"),
  permission("moderation.manage", "Moderate listings and inquiries", "Marketplace"),
  permission("content.manage", "Manage content", "Content"),
  permission("staff.manage", "Manage staff and permissions", "Super admin only", true),
];

const role = (name: string, label: string, granted: string[], configurable = true) => ({
  role: name,
  label,
  description: "",
  configurable,
  permissions: granted,
  member_count: 1,
});

const roles = [
  role("moderator", "Moderator", ["console.view", "moderation.manage"]),
  role("content_manager", "Content Manager", ["console.view", "content.manage"]),
  role("platform_admin", "Platform Admin", ["console.view", "moderation.manage", "content.manage"]),
  role(
    "super_admin",
    "Super Admin",
    permissions.map(({ key }) => key),
    false,
  ),
];

const staffAccount = (id: string, accountRole: string) => ({
  id,
  email: `${id}@example.com`,
  display_name: `Staff ${id}`,
  role: "both",
  account_role: accountRole,
  verified: true,
  status: "Active",
  created_at: "2026-11-01T08:00:00.000Z",
  active_listings: 0,
  last_sign_in_at: null,
});

function stubApi() {
  const fetch = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith("/api/admin/roles")) return Response.json({ roles, permissions });
    if (url.includes("/api/admin/roles/") && init?.method === "PUT") {
      const body = JSON.parse(String(init.body)) as { permissions: string[] };
      return Response.json({ ...roles[0], permissions: body.permissions });
    }
    if (url.includes("/api/admin/users"))
      return Response.json([staffAccount("me", "super_admin"), staffAccount("mod", "moderator")]);
    if (url.endsWith("/api/admin/admins") && init?.method === "POST")
      return Response.json(staffAccount("mod", "content_manager"));
    return Response.json({});
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

describe("Roles and permissions", () => {
  it("edits a role's permissions, keeping super admin and reserved permissions locked", async () => {
    storeSession("me");
    const fetch = stubApi();
    render(<AdminRolesPage />, { wrapper: QueryWrapper });

    const box = (name: string) => screen.getByRole("checkbox", { name }) as HTMLInputElement;
    await screen.findByRole("checkbox", { name: "Moderator: Manage content" });
    expect(box("Super Admin: Manage content")).toBeDisabled();
    expect(box("Super Admin: Manage content")).toBeChecked();
    expect(box("Moderator: Manage staff and permissions")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();

    fireEvent.click(box("Moderator: Manage content"));
    expect(screen.getByText("Unsaved changes: Moderator")).toBeVisible();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    });
    expect(fetch).toHaveBeenCalledWith(
      "http://localhost:4000/api/admin/roles/moderator",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({
          permissions: ["console.view", "moderation.manage", "content.manage"],
        }),
      }),
    );
    expect(await screen.findByText("Saved permissions for Moderator.")).toBeVisible();
  });

  it("keeps the page to the permissions table and adds staff through a modal", async () => {
    storeSession("me");
    const fetch = stubApi();
    render(<AdminRolesPage />, { wrapper: QueryWrapper });
    expect(await screen.findByRole("table", { name: "Permissions by staff role" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Staff members" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Staff roles" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add team member" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Account email"), {
      target: { value: "new@example.com" },
    });
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: "Add as Moderator" }));
    });
    await vi.waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        "http://localhost:4000/api/admin/admins",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ email: "new@example.com", role: "moderator" }),
        }),
      ),
    );
    expect(await screen.findByText("Staff mod is now a Moderator.")).toBeVisible();
  });
});
