import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { useSession } from "@/features/auth/hooks/use-session";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { OfferDetail } from "@/features/marketplace/components/offer-detail";

const route = getRouteApi("/explore/offers/$postId");

export function OfferPage() {
  const { post } = route.useLoaderData();
  const { status } = useSession();
  const navigate = useNavigate();
  const signedOut = status === "signed-out";

  // Product details are for signed-in accounts: signing out here leaves the page.
  useEffect(() => {
    if (signedOut) void navigate({ to: "/explore/offers", replace: true });
  }, [signedOut, navigate]);

  if (signedOut) return null;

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
