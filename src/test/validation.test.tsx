import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  getRouteApi: () => ({ useSearch: () => ({}) }),
  useRouter: () => ({ history: { push: vi.fn() } }),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

import { LoginPage } from "@/features/auth/pages/login-page";
import { registerSchema, validateLoginSearch } from "@/features/auth/schemas/auth.schema";
import {
  EMPTY_LISTING_DRAFT,
  LISTING_STEP_FIELDS,
  listingDraftError,
  toCreateListingInput,
} from "@/features/marketplace/schemas/listing.schema";
import {
  DEFAULT_OFFER_SEARCH,
  parseOfferSearch,
  validateIntentSearch,
} from "@/features/marketplace/schemas/search-params.schema";
import { pageHead } from "@/shared/meta";

afterEach(cleanup);

describe("Search params", () => {
  it("fall back to defaults for missing, unknown or malformed values", () => {
    expect(parseOfferSearch({})).toEqual(DEFAULT_OFFER_SEARCH);
    expect(
      parseOfferSearch({ category: "spaceships", grade: "9", intent: ["buy"], q: 7, extra: "x" }),
    ).toEqual(DEFAULT_OFFER_SEARCH);
    expect(parseOfferSearch({ category: "coffee", region: "guji", q: "G1" })).toMatchObject({
      category: "coffee",
      region: "guji",
      q: "G1",
    });
    expect(validateIntentSearch({ intent: "sell" })).toEqual({ intent: "sell" });
    expect(validateIntentSearch({ intent: "swap" }).intent).toBeUndefined();
  });

  it("only keep in-app paths to return to after signing in", () => {
    expect(validateLoginSearch({ next: "/dashboard/iois" })).toEqual({ next: "/dashboard/iois" });
    expect(validateLoginSearch({ next: "https://evil.example" }).next).toBeUndefined();
    expect(validateLoginSearch({ next: "//evil.example" }).next).toBeUndefined();
  });
});

describe("Listing draft rules", () => {
  const draft = {
    ...EMPTY_LISTING_DRAFT,
    intent: "sell" as const,
    categoryId: "coffee" as const,
    productId: "export-coffee",
  };

  it("check each step's own fields before moving on", () => {
    expect(listingDraftError(EMPTY_LISTING_DRAFT, LISTING_STEP_FIELDS[0])).toBe(
      "Choose Buy or Sell to continue.",
    );
    expect(listingDraftError({ ...draft, productId: "" }, LISTING_STEP_FIELDS[1])).toBe(
      "Choose a product.",
    );
    // A later step's problem does not block an earlier step.
    expect(listingDraftError({ ...draft, priceAmount: "-1" }, LISTING_STEP_FIELDS[1])).toBeNull();
    expect(listingDraftError({ ...draft, priceAmount: "-1" })).toBe("Enter a price of 0 or more.");
    expect(listingDraftError({ ...draft, imageUrl: "javascript:alert(1)" })).toBe(
      "Use a full image link starting with https://.",
    );
    expect(listingDraftError({ ...draft, availableFrom: "2026-02-30" })).toBe(
      "Enter a valid date.",
    );
  });

  it("send only what applies to the category", () => {
    expect(
      toCreateListingInput({
        ...draft,
        categoryId: "oil-seeds",
        productId: "general",
        region: "guji",
        quantity: " 40 MT ",
        priceOnRequest: true,
        priceAmount: "100",
      }),
    ).toEqual({
      intent: "sell",
      category: "oil-seeds",
      product: "general",
      quantity: "40 MT",
      price_amount: null,
      price_currency: "USD",
    });
  });

  it("match the API's account rules", () => {
    const valid = {
      email: " Trader@Example.com ",
      password: "a".repeat(12),
      display_name: " Union ",
      role: "seller",
    };
    expect(registerSchema.parse(valid)).toEqual({
      ...valid,
      email: "trader@example.com",
      display_name: "Union",
    });
    expect(registerSchema.safeParse({ ...valid, password: "short" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, role: "admin" }).success).toBe(false);
  });
});

describe("Sign in form", () => {
  it("shows each field's problem without calling the API", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    render(<LoginPage />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "not-an-email" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Enter a valid email address.")).toBeVisible();
    expect(screen.getByText("Enter your password.")).toBeVisible();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(fetch).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("Page meta", () => {
  it("adds the site name, share tags, and keeps private pages out of search", () => {
    expect(pageHead({ title: "Inquiries", private: true }).meta).toEqual([
      { title: "Inquiries — ANKUARU" },
      { name: "robots", content: "noindex, nofollow" },
    ]);
    expect(pageHead({ title: "Home", fullTitle: true, description: "D", share: {} }).meta).toEqual([
      { title: "Home" },
      { name: "description", content: "D" },
      { property: "og:title", content: "Home" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:description", content: "D" },
    ]);
  });
});
