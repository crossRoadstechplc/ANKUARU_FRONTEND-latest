import { getRouteApi } from "@tanstack/react-router";

import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { OfferDetail } from "@/features/marketplace/components/offer-detail";

const route = getRouteApi("/explore/offers/$postId");

export function OfferPage() {
  const { post } = route.useLoaderData();

  return (
    <MarketplaceShell width="narrow">
      <main id="main-content" className="mx-auto max-w-6xl px-4 py-6 sm:px-5 sm:py-8">
        <OfferDetail post={post} />
      </main>
    </MarketplaceShell>
  );
}
