import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ location: { pathname: "/admin/verification", href: "/admin/verification" } }),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

import { AdminVerificationPage } from "@/features/admin/pages/admin-verification-page";
import { QueryWrapper, storeSession } from "@/test/query";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const request = {
  id: "verification-1",
  trader_id: "trader-1",
  trader_name: "Sidama Union",
  verification_type: "business",
  details: { registration_number: "REG-123" },
  document_summary: "Business license",
  status: "Pending",
  created_at: "2026-11-01T08:00:00.000Z",
};

describe("People and access verification queue", () => {
  it("shows requests in a sortable table and handles review failures explicitly", async () => {
    storeSession("admin-1");
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/api/admin/access"))
        return Response.json({
          id: "admin-1",
          role: "super_admin",
          permissions: ["console.view", "kyc.review"],
        });
      if (url.endsWith("/api/admin/verifications") && !init?.method)
        return Response.json([request]);
      if (url.endsWith(`/api/admin/verifications/${request.id}`) && init?.method === "PATCH")
        return Response.json({ message: "Review could not be saved." }, { status: 500 });
      return Response.json([]);
    });
    vi.stubGlobal("fetch", fetch);

    render(<AdminVerificationPage />, { wrapper: QueryWrapper });

    expect(await screen.findByText("Sidama Union")).toBeVisible();
    expect(
      screen.getByRole("table", { name: "Verification requests awaiting review" }),
    ).toBeVisible();
    expect(screen.getByText("Business license")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Sort by created_at" }));
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The request could not be updated: Review could not be saved.",
    );
    expect(fetch).toHaveBeenCalledWith(
      `http://localhost:4000/api/admin/verifications/${request.id}`,
      expect.objectContaining({ method: "PATCH", body: JSON.stringify({ status: "Approved" }) }),
    );
  });
});
