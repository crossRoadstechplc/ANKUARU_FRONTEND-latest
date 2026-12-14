import { Link } from "@tanstack/react-router";
import { Bookmark, Search, X } from "lucide-react";

import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { MarketPostCard } from "@/features/marketplace/components/market-post-card";
import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import { useSavedSearches } from "@/features/marketplace/hooks/use-saved-searches";
import { ListingGridSkeleton } from "@/features/marketplace/components/skeletons/listing-grid-skeleton";
import { useSavedPosts } from "@/features/marketplace/hooks/use-listing-lookups";
import { parseOfferSearch } from "@/features/marketplace/lib/market-post-filters";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import { PageHeader } from "@/features/dashboard/components/ui/workspace";
import { useLanguage } from "@/shared/i18n/use-language";

export function SavedPage() {
  const { t } = useLanguage();
  const { savedIds } = useSavedListings();
  const { searches, removeSearch } = useSavedSearches();
  // Only the saved listings are fetched; ones no longer live drop out.
  const { posts: savedPosts, isPending } = useSavedPosts(savedIds);
  return (
    <>
      <PageHeader title={t("dash.nav.saved")} subtitle={t("saved.subtitle")} />
      <div className="space-y-6">
        <DashPanel title={t("saved.searches")}>
          {searches.length === 0 && <EmptyHint icon={Search} title={t("saved.noSearches")} />}
          <ul className="divide-y divide-t-border">
            {searches.map((search) => (
              <li key={search.id} className="flex items-center justify-between gap-3 py-2.5">
                <Link
                  to="/explore/offers"
                  search={parseOfferSearch(search.params)}
                  className="inline-flex min-w-0 items-center gap-2 text-sm font-medium text-t-primary hover:underline"
                >
                  <Search className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="truncate">{search.label}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => removeSearch(search.id)}
                  aria-label={t("saved.removeSearch", { label: search.label })}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-t-muted hover:bg-t-bg"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </DashPanel>
        <DashPanel title={t("saved.listings")}>
          {isPending && savedIds.length > 0 && (
            <ListingGridSkeleton
              count={Math.min(savedIds.length, 3)}
              imageClass="aspect-[5/3]"
              className="gap-4 sm:grid-cols-2 xl:grid-cols-3"
            />
          )}
          {!isPending && savedPosts.length === 0 && (
            <EmptyHint
              icon={Bookmark}
              title={t("saved.noListings")}
              description={t("saved.noListingsText")}
              action={
                <Link to="/explore/offers" className={emptyHintActionClass}>
                  {t("dash.browseMarket")}
                </Link>
              }
            />
          )}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {savedPosts.map((post) => (
              <MarketPostCard key={post.id} post={post} />
            ))}
          </div>
        </DashPanel>
      </div>
    </>
  );
}
