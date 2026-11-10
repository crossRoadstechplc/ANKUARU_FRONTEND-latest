import { Link } from "@tanstack/react-router";
import { Bookmark, Search, X } from "lucide-react";

import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { MarketPostCard } from "@/features/marketplace/components/market-post-card";
import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import { useSavedSearches } from "@/features/marketplace/hooks/use-saved-searches";
import { ListingGridSkeleton } from "@/features/marketplace/components/skeletons/listing-grid-skeleton";
import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";
import { parseOfferSearch } from "@/features/marketplace/lib/market-post-filters";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import { PageHeader } from "@/features/dashboard/components/ui/workspace";

export function SavedPage() {
  const { savedIds } = useSavedListings();
  const { searches, removeSearch } = useSavedSearches();
  const { posts, isPending } = useMarketPosts();
  const savedPosts = posts.filter((post) => savedIds.includes(post.id));
  return (
    <>
      <PageHeader title="Saved" subtitle="Listings and searches you saved to come back to." />
      <div className="space-y-6">
        <DashPanel title="Saved searches">
          {searches.length === 0 && (
            <EmptyHint
              icon={Search}
              title="No saved searches yet"
              description="Filter the market, then choose “Save search” to come back to it in one tap."
            />
          )}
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
                  aria-label={`Remove saved search ${search.label}`}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-t-muted hover:bg-t-bg"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </DashPanel>
        <DashPanel title="Saved listings">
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
              title="No saved listings yet"
              description="Tap the bookmark on any listing to keep it here while you compare offers."
              action={
                <Link to="/explore/offers" className={emptyHintActionClass}>
                  Browse the market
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
