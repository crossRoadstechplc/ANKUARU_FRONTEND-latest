import { Link } from "@tanstack/react-router";

import type { ListingRecord } from "@/features/marketplace/api/marketplace.api";

/** What happened to the posted listing(s); several when a multi-product listing was posted. */
export function PublishedNotice({
  listings,
  verified = false,
  onCreateAnother,
}: {
  listings: ListingRecord[];
  /** A verified trader's draft only needs submitting; others must verify first. */
  verified?: boolean;
  onCreateAnother: () => void;
}) {
  const [first] = listings;
  if (!first) return null;
  const many = listings.length > 1;
  // All products of one post share a status: they are posted the same way.
  const status = first.status;
  const refs = many ? `${listings.length} listings` : first.reference;
  const verb = many ? "are" : "is";

  return (
    <div className="rounded-2xl border border-t-border bg-t-surface p-8 text-center">
      <p className="text-3xl" aria-hidden>
        ✓
      </p>
      <p className="mt-3 font-display text-2xl font-semibold text-t-ink">
        {status === "Active"
          ? many
            ? `${listings.length} listings published`
            : "Listing published"
          : status === "Pending Review"
            ? "Submitted for approval"
            : many
              ? `${listings.length} drafts saved`
              : "Draft saved"}
      </p>
      <p className="mt-2 text-sm text-t-muted">
        {status === "Active"
          ? `${refs} ${verb} live on the market. Inquiries will appear in your dashboard.`
          : status === "Pending Review"
            ? `${refs} ${verb} with our team for review. ${many ? "Each goes" : "It goes"} live once approved; you can follow ${many ? "their" : "its"} status in My listings.`
            : verified
              ? `${refs} ${verb} saved as ${many ? "drafts" : "a draft"} in My listings. Review ${many ? "them" : "it"} there and submit for approval when you're ready.`
              : `${refs} ${verb} saved as ${many ? "drafts" : "a draft"}. Verify your phone and identity to submit for approval and contact other traders.`}
      </p>
      {many && (
        <ul className="mx-auto mt-4 flex max-w-md flex-wrap justify-center gap-2">
          {listings.map((listing) => (
            <li
              key={listing.id}
              className="rounded-full bg-t-soft/70 px-3 py-1 text-xs font-semibold text-t-ink"
            >
              {listing.reference}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        {status === "Active" && !many ? (
          <Link
            to="/explore/offers/$postId"
            params={{ postId: first.id }}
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
