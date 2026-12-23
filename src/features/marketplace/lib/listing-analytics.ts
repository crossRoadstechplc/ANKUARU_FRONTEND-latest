import type { ListingRecord } from "@/features/marketplace/api/marketplace.api";
import { token, track } from "@/shared/lib/analytics";

/** The API's status for a listing that went live or to review; anything else is a draft. */
const SUBMITTED_STATUS: Record<string, "active" | "pending_review"> = {
  Active: "active",
  "Pending Review": "pending_review",
};

/**
 * Reports listings the API has just accepted. Live and in-review listings are
 * `listing_submitted`; drafts are `listing_draft_saved` and never count as submitted.
 */
export function reportListingsSaved(
  listings: ListingRecord[],
  source: "posting_form" | "my_listings",
  guestStarted = false,
) {
  const [first] = listings;
  if (!first) return;
  const common = {
    listing_intent: first.intent,
    item_category: token(first.category),
    product_count: listings.length,
  };
  const status = SUBMITTED_STATUS[first.status];
  if (status) {
    track("listing_submitted", {
      ...common,
      listing_status: status,
      submission_source: source,
    });
  } else if (source === "posting_form") {
    track("listing_draft_saved", { ...common, guest_started: guestStarted });
  }
}
