import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { OfferDetailSkeleton } from "@/features/marketplace/components/skeletons/offer-detail-skeleton";

/** The offer page's frame with a placeholder where the listing will appear. */
export function OfferPageSkeleton() {
  return (
    <MarketplaceShell breadcrumbs={false}>
      <main id="main-content" className="bg-t-surface">
        <div className="page-container pb-28 pt-5 sm:pt-6 md:pb-24">
          <OfferDetailSkeleton />
        </div>
      </main>
    </MarketplaceShell>
  );
}
