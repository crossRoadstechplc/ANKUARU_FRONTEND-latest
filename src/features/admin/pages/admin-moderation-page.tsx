import { BadgeCheck, CircleAlert, ClipboardCheck, ImageOff } from "lucide-react";
import { useState } from "react";

import type { AdminListing } from "@/features/admin/api/admin.api";
import { ReviewActions } from "@/features/admin/components/listings/review-actions";
import { AdminCard, AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { useReviewListing, useReviewQueue } from "@/features/admin/hooks/use-listing-review";
import { FormAlert } from "@/features/auth/components/form-alert";
import { useSession } from "@/features/auth/hooks/use-session";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import { EmptyHint } from "@/features/marketplace/components/empty-state";
import { cn } from "@/shared/lib/utils";
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";

/** Buy and sell posts waiting for a staff decision before they reach the market. */
export function AdminModerationPage() {
  const { t } = useLanguage();
  const queue = useReviewQueue();
  const review = useReviewListing();
  const { user } = useSession();
  const [notice, setNotice] = useState("");
  const listings = queue.data?.items ?? [];
  const waiting = queue.data?.total ?? 0;

  return (
    <>
      <AdminPageHeader title={t("adm.listingApprovals")} />
      <p
        role="status"
        aria-live="polite"
        className="mb-4 text-sm font-semibold text-t-success empty:hidden"
      >
        {notice}
      </p>
      {review.error && (
        <div className="mb-4">
          <FormAlert message={review.error.message} />
        </div>
      )}
      {queue.isError && (
        <FormAlert message={`The review queue could not be loaded: ${queue.error.message}`} />
      )}
      <AdminCard
        title={t("adm.waitingForReview")}
        {...(queue.isPending
          ? {}
          : {
              description:
                waiting > listings.length
                  ? `${waiting} to review · showing the oldest ${listings.length}`
                  : `${waiting} to review`,
            })}
        flush
      >
        {queue.isPending ? (
          <TableRowsSkeleton rows={4} label={t("adm.loadingListingsToReview")} />
        ) : listings.length === 0 ? (
          <div className="p-5">
            <EmptyHint icon={ClipboardCheck} title={t("adm.nothingToReview")} />
          </div>
        ) : (
          <ul className="divide-y divide-t-border">
            {listings.map((listing) => (
              <ReviewItem
                key={listing.id}
                listing={listing}
                own={listing.owner_id === user?.id}
                pending={review.isPending && review.variables?.id === listing.id}
                onDecide={(decision) =>
                  review.mutate(decision, {
                    onSuccess: () =>
                      setNotice(
                        decision.decision === "approve"
                          ? `${listing.reference} is now live on the market.`
                          : `${listing.reference} was rejected; the trader can see why.`,
                      ),
                  })
                }
              />
            ))}
          </ul>
        )}
      </AdminCard>
    </>
  );
}

function ReviewItem({
  listing,
  own,
  pending,
  onDecide,
}: {
  listing: AdminListing;
  /** Staff cannot review their own listings. */
  own: boolean;
  pending: boolean;
  onDecide: Parameters<typeof ReviewActions>[0]["onDecide"];
}) {
  const { t } = useLanguage();
  const [imageFailed, setImageFailed] = useState(false);
  const ownerReady = listing.owner_verified && listing.owner_status === "Active";
  const name = `${listing.product} (${listing.reference})`;
  const facts: [string, string | null][] = [
    ["Quantity", listing.quantity],
    [
      "Price",
      listing.price_amount != null
        ? `${formatNumber(listing.price_amount)} ${listing.price_currency}`
        : t("adm.onRequest"),
    ],
    ["Origin", listing.region],
    ["Grade", listing.grade],
    ["Process", listing.process],
    ["Available", listing.available_from],
    ["Source", listing.source === "web" ? null : listing.source],
  ];

  return (
    <li className="grid gap-4 p-5 md:grid-cols-[7rem_1fr_auto]">
      <div className="aspect-square w-28 overflow-hidden rounded-xl bg-t-bg">
        {listing.image_url && !imageFailed ? (
          <img
            src={listing.image_url}
            alt={listing.product}
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="grid h-full place-items-center text-t-muted">
            <ImageOff className="h-6 w-6" aria-hidden />
            <span className="sr-only">{t("adm.noPhoto")}</span>
          </div>
        )}
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
              listing.intent === "buy"
                ? "bg-blue-100 text-blue-800"
                : "bg-emerald-100 text-emerald-900",
            )}
          >
            {listing.intent === "buy" ? t("dash.buyRequest") : t("dash.sellOffer")}
          </span>
          <h3 className="font-display text-base font-semibold text-t-ink">{listing.product}</h3>
          <span className="text-xs text-t-muted">{listing.reference}</span>
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-t-ink/85">
          {listing.owner_name ?? listing.owner_id}
          {ownerReady ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-t-success">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> Verified trader
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
              <CircleAlert className="h-3.5 w-3.5" aria-hidden /> Not verified or not active
            </span>
          )}
          <span className="text-xs text-t-muted">
            · submitted {formatDashDate(listing.created_at)}
          </span>
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
          {facts
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label} className="flex gap-1.5">
                <dt className="text-t-muted">{label}:</dt>
                <dd className="font-medium text-t-ink">{value}</dd>
              </div>
            ))}
        </dl>
        {listing.description && (
          <p className="mt-3 line-clamp-3 whitespace-pre-line text-sm text-t-muted">
            {listing.description}
          </p>
        )}
      </div>
      <div className="md:self-center">
        {own ? (
          <p className="max-w-40 text-xs text-t-muted">
            {t("adm.yourOwnListingAnotherStaff")}
          </p>
        ) : (
          <ReviewActions
            id={listing.id}
            name={name}
            disabled={pending}
            canApprove={ownerReady}
            onDecide={onDecide}
          />
        )}
      </div>
    </li>
  );
}
