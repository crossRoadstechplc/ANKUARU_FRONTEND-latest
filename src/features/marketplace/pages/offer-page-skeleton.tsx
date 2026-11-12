import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { OfferDetailSkeleton } from "@/features/marketplace/components/skeletons/offer-detail-skeleton";

/** The offer page's frame with a placeholder where the listing will appear. */
export function OfferPageSkeleton() {
  return (
    <MarketplaceShell width="narrow">
      <main id="main-content" className="bg-t-surface">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6">
          <OfferDetailSkeleton />
        </div>
      </main>
    </MarketplaceShell>
  );
}
