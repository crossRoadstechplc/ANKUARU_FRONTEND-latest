import { getRouteApi } from "@tanstack/react-router";

import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { OfferDetail } from "@/features/marketplace/components/offer-detail";

const route = getRouteApi("/explore/offers/$postId");

export function OfferPage() {
  const { post } = route.useLoaderData();

  return (
    <MarketplaceShell width="narrow">
      <main id="main-content" className="bg-t-surface">
        <div className="mx-auto max-w-6xl px-6 pb-28 pt-5 sm:px-12 sm:pt-6 md:pb-24">
          <OfferDetail post={post} />
        </div>
      </main>
    </MarketplaceShell>
  );
}
