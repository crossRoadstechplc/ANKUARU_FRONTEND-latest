import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { OfferDetailSkeleton } from "@/features/marketplace/components/skeletons/offer-detail-skeleton";

/** The offer page's frame with a placeholder where the listing will appear. */
export function OfferPageSkeleton() {
  return (
    <MarketplaceShell width="narrow">
      <main id="main-content" className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-8">
        <OfferDetailSkeleton />
      </main>
    </MarketplaceShell>
  );
}
