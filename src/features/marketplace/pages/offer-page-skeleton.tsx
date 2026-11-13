import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { OfferDetailSkeleton } from "@/features/marketplace/components/skeletons/offer-detail-skeleton";

/** The offer page's frame with a placeholder where the listing will appear. */
export function OfferPageSkeleton() {
  return (
    <MarketplaceShell width="narrow">
      <main id="main-content" className="bg-t-surface">
        <div className="mx-auto max-w-7xl px-4 pb-28 pt-5 sm:px-6 sm:pt-6 md:pb-24">
          <OfferDetailSkeleton />
        </div>
      </main>
    </MarketplaceShell>
  );
}
