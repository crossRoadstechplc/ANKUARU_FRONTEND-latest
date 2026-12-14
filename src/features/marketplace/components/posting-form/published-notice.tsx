import { Link } from "@tanstack/react-router";

import type { ListingRecord } from "@/features/marketplace/api/marketplace.api";
import { useLanguage } from "@/shared/i18n/use-language";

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
  const { t } = useLanguage();
  const [first] = listings;
  if (!first) return null;
  const many = listings.length > 1;
  // All products of one post share a status: they are posted the same way.
  const status = first.status;
  const form = many ? "many" : "one";
  const vars = { count: listings.length, ref: first.reference };

  return (
    <div className="rounded-2xl border border-t-border bg-t-surface p-8 text-center">
      <p className="text-3xl" aria-hidden>
        ✓
      </p>
      <p className="mt-3 font-display text-2xl font-semibold text-t-ink">
        {status === "Active"
          ? t(`pub.published.${form}`, vars)
          : status === "Pending Review"
            ? t("pub.submitted")
            : t(`pub.draft.${form}`, vars)}
      </p>
      <p className="mt-2 text-sm text-t-muted">
        {status === "Active"
          ? t(`pub.live.${form}`, vars)
          : status === "Pending Review"
            ? t(`pub.review.${form}`, vars)
            : verified
              ? t(`pub.draftVerified.${form}`, vars)
              : t(`pub.draftUnverified.${form}`, vars)}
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
            {t("pub.viewListing")}
          </Link>
        ) : (
          <Link
            to="/dashboard/iois"
            className="ank-btn inline-flex h-12 items-center justify-center rounded-xl bg-t-cta px-5 text-sm font-semibold text-white"
          >
            {t("pub.viewMine")}
          </Link>
        )}
        <button
          type="button"
          className="ank-btn h-12 rounded-xl border border-t-border px-5 text-sm font-semibold"
          onClick={onCreateAnother}
        >
          {t("pub.createAnother")}
        </button>
      </div>
    </div>
  );
}
