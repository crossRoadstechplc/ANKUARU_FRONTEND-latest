import { Link } from "@tanstack/react-router";

import { MarketPostCard } from "@/features/marketplace/components/market-post-card";
import { ListingGridSkeleton } from "@/features/marketplace/components/skeletons/listing-grid-skeleton";
import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";
import { discoveryIntent, type MarketplaceMode } from "@/features/marketplace/lib/marketplace-mode";

const copy: Record<MarketplaceMode, { title: string; subtitle: string; viewAll: string }> = {
  buy: {
    title: "Sell offers for you",
    subtitle: "Lots from exporters, cooperatives and aggregators",
    viewAll: "See all sell offers",
  },
  sell: {
    title: "Buyers looking for supply",
    subtitle: "Open requests from importers, processors and mills",
    viewAll: "See all buy requests",
  },
};

/** The listings a visitor needs for their chosen side: offers for buyers, requests for sellers. */
export function FeaturedIois({ mode }: { mode: MarketplaceMode }) {
  const intent = discoveryIntent(mode);
  const { posts, isPending } = useMarketPosts();
  const listings = posts.filter(
    (post) => post.intent === intent && ["Active", "Closing Soon"].includes(post.status),
  );
  const text = copy[mode];

  return (
    <section
      className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-12"
      aria-labelledby="market-opportunities-heading"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="market-opportunities-heading"
            className="text-2xl font-bold tracking-tight text-t-ink sm:text-3xl"
          >
            {text.title}
          </h2>
          <p className="mt-1 text-sm text-t-muted">{text.subtitle}</p>
        </div>
        {listings.length > 0 && (
          <Link
            to="/explore/offers"
            search={{ intent }}
            className="text-sm font-semibold text-t-primary hover:underline"
          >
            {text.viewAll} ({listings.length}) →
          </Link>
        )}
      </div>
      {isPending ? (
        <ListingGridSkeleton
          count={4}
          imageClass="aspect-[5/3]"
          className="mt-5 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        />
      ) : listings.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-t-border bg-t-surface px-5 py-10 text-center text-sm text-t-muted">
          No listings yet. New {intent === "sell" ? "sell offers" : "buy requests"} will appear
          here.
        </p>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {listings.slice(0, 4).map((post) => (
            <MarketPostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </section>
  );
}
