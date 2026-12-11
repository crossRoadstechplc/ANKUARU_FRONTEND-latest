import { Navigate } from "@tanstack/react-router";

import { useSession } from "@/features/auth/hooks/use-session";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { OfferDetail } from "@/features/marketplace/components/offer-detail";
import type { MarketPost } from "@/features/marketplace/types/commodity";

export function OfferPage({ post }: { post: MarketPost }) {
  const { status } = useSession();

  // Product details are for signed-in accounts: signing out here leaves the page.
  if (status === "signed-out") return <Navigate to="/explore/offers" replace />;

  return (
    <MarketplaceShell breadcrumbs={false}>
      <main id="main-content" className="bg-t-surface">
        <div className="page-container pb-6 pt-3 sm:pt-6 md:pb-24">
          <OfferDetail post={post} />
        </div>
      </main>
    </MarketplaceShell>
  );
}
