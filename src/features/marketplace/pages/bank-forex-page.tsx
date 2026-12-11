import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useEffect } from "react";

import { useSignInModal } from "@/features/auth/stores/sign-in-modal-store";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { BankForexDetail } from "@/features/marketplace/components/simple-home/bank-forex-detail";

/** One bank's USD/ETB rates and history, with every other bank beside it. */
export function BankForexPage({ bank }: { bank: string }) {
  const hideSignIn = useSignInModal((state) => state.hide);
  // This page is a public preview: a login prompt from the previous page must not cover it.
  useEffect(() => {
    hideSignIn();
  }, [bank, hideSignIn]);

  return (
    <MarketplaceShell breadcrumbs={false}>
      <main id="main-content" className="pb-24 sm:pb-32">
        <div className="page-container pt-6 sm:pt-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-t-muted">
            <Link to="/" className="text-t-primary hover:underline">
              Home
            </Link>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <span className="text-t-muted">Forex rates</span>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <span aria-current="page" className="truncate text-t-ink">
              {bank}
            </span>
          </nav>
        </div>
        <div className="page-container pt-4">
          <BankForexDetail bank={bank} />
        </div>
      </main>
    </MarketplaceShell>
  );
}
