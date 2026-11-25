import { Link } from "@tanstack/react-router";

import type { ListingRecord } from "@/features/marketplace/api/marketplace.api";

export function PublishedNotice({
  listing,
  verified = false,
  onCreateAnother,
}: {
  listing: ListingRecord;
  /** A verified trader's draft only needs submitting; others must verify first. */
  verified?: boolean;
  onCreateAnother: () => void;
}) {
  return (
    <div className="rounded-2xl border border-t-border bg-t-surface p-8 text-center">
      <p className="text-3xl" aria-hidden>
        ✓
      </p>
      <p className="mt-3 font-display text-2xl font-semibold text-t-ink">
        {listing.status === "Active"
          ? "Listing published"
          : listing.status === "Pending Review"
            ? "Submitted for approval"
            : "Draft saved"}
      </p>
      <p className="mt-2 text-sm text-t-muted">
        {listing.status === "Active"
          ? `${listing.reference} is live on the market. Inquiries will appear in your dashboard.`
          : listing.status === "Pending Review"
            ? `${listing.reference} is with our team for review. It goes live once approved; you can follow its status in My listings.`
            : verified
              ? `${listing.reference} is saved as a draft in My listings. Review it there and submit it for approval when you're ready.`
              : `${listing.reference} is saved as a draft. Verify your phone and identity to submit it for approval and contact other traders.`}
      </p>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        {listing.status === "Active" ? (
          <Link
            to="/explore/offers/$postId"
            params={{ postId: listing.id }}
            className="ank-btn inline-flex h-12 items-center justify-center rounded-xl bg-t-cta px-5 text-sm font-semibold text-white"
          >
            View listing
          </Link>
        ) : (
          <Link
            to="/dashboard/iois"
            className="ank-btn inline-flex h-12 items-center justify-center rounded-xl bg-t-cta px-5 text-sm font-semibold text-white"
          >
            View my listings
          </Link>
        )}
        <button
          type="button"
          className="ank-btn h-12 rounded-xl border border-t-border px-5 text-sm font-semibold"
          onClick={onCreateAnother}
        >
          Create another
        </button>
      </div>
    </div>
  );
}
