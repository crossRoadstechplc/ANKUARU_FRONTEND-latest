import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { authorizedFetch, signIn, signOut } from "@/features/auth/api/auth.api";
import { useSession } from "@/features/auth/hooks/use-session";
import { authHeaders, clearSession, readSession } from "@/features/auth/lib/session";
import { storeSession } from "@/test/query";

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const user = {
  id: "trader-1",
  email: "trader@example.com",
  display_name: "Sidama Union",
  role: "seller",
  account_role: "user",
  verified: false,
  status: "Active",
};

describe("Trader sessions", () => {
  it("signs in through the API and signs out everywhere it is shown", async () => {
    const fetch = vi.fn(async () =>
      Response.json({
        user,
        access_token: "a".repeat(43),
        token_type: "Bearer",
        expires_at: new Date(Date.now() + 60_000).toISOString(),
      }),
    );
    vi.stubGlobal("fetch", fetch);
    const { result } = renderHook(useSession);
    expect(result.current).toEqual({ status: "signed-out", user: null });

    await act(() => signIn("trader@example.com", "correct horse battery"));
    expect(fetch).toHaveBeenCalledWith(
      "http://localhost:4000/api/auth/login",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ email: "trader@example.com", password: "correct horse battery" }),
      }),
    );
    expect(result.current).toEqual({ status: "signed-in", user });
    expect(authHeaders()).toEqual({ authorization: `Bearer ${"a".repeat(43)}` });

    await act(signOut);
    expect(result.current).toEqual({ status: "signed-out", user: null });
    expect(fetch).toHaveBeenLastCalledWith("http://localhost:4000/api/auth/logout", {
      method: "POST",
      headers: { authorization: `Bearer ${"a".repeat(43)}` },
    });
  });

  it("shows the API's reason when sign in fails and stays signed out", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(
          { error: "invalid_credentials", message: "Email or password is incorrect." },
          { status: 401 },
        ),
      ),
    );
    await expect(signIn("trader@example.com", "wrong")).rejects.toThrow(
      "Email or password is incorrect.",
    );
    expect(readSession()).toBeNull();
  });

  it("ignores expired sessions and follows sign-outs made in another tab", () => {
    localStorage.setItem(
      "ankuaru-session",
      JSON.stringify({ token: "x", expiresAt: "2000-01-01T00:00:00Z", user }),
    );
    expect(readSession()).toBeNull();

    storeSession();
    const { result } = renderHook(useSession);
    expect(result.current.status).toBe("signed-in");
    act(() => {
      localStorage.removeItem("ankuaru-session");
      window.dispatchEvent(new StorageEvent("storage", { key: "ankuaru-session" }));
    });
    expect(result.current.status).toBe("signed-out");
  });

  it("clears a session the API no longer accepts", async () => {
    storeSession();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ error: "unauthorized" }, { status: 401 })),
    );
    const response = await authorizedFetch("/api/my-listings");
    expect(response.status).toBe(401);
    expect(readSession()).toBeNull();
    clearSession();
  });
});
