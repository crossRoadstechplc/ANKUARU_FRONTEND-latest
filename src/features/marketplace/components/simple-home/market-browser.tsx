import { Link } from "@tanstack/react-router";
import { ChevronRight, PackageSearch, Store } from "lucide-react";
import { useMemo, useState } from "react";

import { latestAcrossCategories } from "@/features/marketplace/lib/new-listings";
import { HomeListingCard } from "@/features/marketplace/components/simple-home/home-listing-card";
import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import { useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import type { MarketPost, PostIntent } from "@/features/marketplace/types/commodity";
import { LoadingRegion, Skeleton } from "@/shared/components/ui/skeleton";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/**
 * How many listings the home page shows: one row of four, each from a different
 * commodity while there are enough, so the row spans the categories.
 */
const HOME_LISTINGS = 4;

/** One row of four on wide screens, two on tablets, one on phones. */
const GRID_CLASS = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-5";

/** Placeholder cards laid out like the grid, so nothing jumps when listings arrive. */
function HomeListingsSkeleton() {
  return (
    <LoadingRegion label="Loading listings" className={GRID_CLASS}>
      {Array.from({ length: HOME_LISTINGS }, (_, index) => (
        <div
          key={index}
          className="flex flex-col overflow-hidden rounded-2xl border border-t-border bg-t-surface shadow-[var(--ank-elev)]"
        >
          <Skeleton className="aspect-[4/3] rounded-none" />
          <div className="flex flex-col gap-2 p-4">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
            <div className="flex items-center justify-between gap-3 pt-3">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>
        </div>
      ))}
    </LoadingRegion>
  );
}

/** Buyers browse sell offers; sellers browse buy requests. */
const TABS = [
  {
    intent: "sell",
    labelKey: "nav.buy",
    icon: PackageSearch,
    emptyKey: "market.noneYetSell",
  },
  { intent: "buy", labelKey: "nav.sell", icon: Store, emptyKey: "market.noneYetBuy" },
] as const satisfies readonly {
  intent: PostIntent;
  labelKey: "nav.buy" | "nav.sell";
  icon: unknown;
  emptyKey: "market.noneYetSell" | "market.noneYetBuy";
}[];

/**
 * The newest open listings on the chosen side, one per commodity first, with a way
 * into the full marketplace. Prices stay hidden until the visitor signs in.
 */
export function MarketBrowser({ posts, isPending }: { posts: MarketPost[]; isPending: boolean }) {
  const { showPrices, locked } = useShowPrices();
  const { savedIds, toggleSaved } = useSavedListings();
  const { t } = useLanguage();
  const [intent, setIntent] = useState<PostIntent>("sell");
  const tab = TABS.find((item) => item.intent === intent) ?? TABS[0];

  // The newest open listings on this side, spread across every commodity.
  const latest = useMemo(
    () => latestAcrossCategories(posts, intent, HOME_LISTINGS),
    [posts, intent],
  );

  return (
    <section
      id="market"
      className="page-container scroll-mt-20 pt-8 sm:pt-10"
      aria-label="Latest listings"
    >
      <div
        role="tablist"
        aria-label="Listings"
        className="mx-auto flex w-fit rounded-full border border-t-border bg-t-surface p-1 shadow-sm"
      >
        {TABS.map(({ intent: value, labelKey, icon: Icon }) => {
          const selected = value === intent;
          return (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setIntent(value)}
              className={cn(
                "ank-btn inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-[15px] font-semibold transition-colors sm:px-6 sm:text-base",
                selected
                  ? value === "sell"
                    ? "bg-t-primary text-white"
                    : "bg-t-cta text-white"
                  : "text-t-muted hover:text-t-ink",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {t(labelKey)}
            </button>
          );
        })}
      </div>

      <div className="mt-6" role="tabpanel">
        {isPending ? (
          <HomeListingsSkeleton />
        ) : latest.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-t-border px-4 py-10 text-center text-sm text-t-muted">
            {t(tab.emptyKey)}
          </p>
        ) : (
          <ul aria-label="Latest listings" className={GRID_CLASS}>
            {latest.map((post) => (
              <li key={post.id} className="min-w-0">
                <HomeListingCard
                  post={post}
                  showPrices={showPrices}
                  locked={locked}
                  saved={savedIds.includes(post.id)}
                  onToggleSave={toggleSaved}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 text-center">
        <Link
          to="/explore/offers"
          search={{ intent }}
          className="inline-flex items-center gap-0.5 text-sm font-medium text-t-muted transition-colors hover:text-t-primary"
        >
          See all listings
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
