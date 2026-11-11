import { describe, expect, it } from "vitest";

import type { ListingRecord } from "@/features/marketplace/api/marketplace.api";
import { listingToPost } from "@/features/marketplace/lib/listing-post";

const listing: ListingRecord = {
  id: "legacy-listing-1",
  owner_id: "legacy-user-1",
  reference: "LEGACY-1",
  intent: "sell",
  category: "coffee",
  product: "export-coffee",
  quantity: "20 Quintal",
  price_amount: 500,
  price_currency: "ETB",
  available_from: null,
  description: "Coffee from Sidama",
  image_url: null,
  region: "Sidama",
  grade: "2",
  process: "Washed",
  transaction_type: null,
  source: "legacy-ankuaru",
  source_reference: "CoffeeandMainCommodity:1",
  status: "Active",
  created_at: "2026-10-05T10:00:00.000Z",
  owner_name: "Legacy trader",
  owner_verified: false,
};

describe("listingToPost", () => {
  it("shows active legacy listings without presenting their owners as verified", () => {
    const post = listingToPost(listing);

    expect(post).not.toBeNull();
    expect(post?.productName).toBe("Export Coffee");
    expect(post?.verifiedSupplier).toBe(false);
    expect(post?.phoneVerified).toBe(false);
  });

  it("continues hiding non-legacy listings from unverified owners", () => {
    expect(listingToPost({ ...listing, source: "web" })).toBeNull();
  });
});
