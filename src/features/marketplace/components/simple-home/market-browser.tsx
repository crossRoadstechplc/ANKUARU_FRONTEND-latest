import { Link } from "@tanstack/react-router";
import { ChevronRight, PackageSearch, Store } from "lucide-react";
import { useState } from "react";

import { HomeListingCard } from "@/features/marketplace/components/simple-home/home-listing-card";
import { useLatestPerCategory } from "@/features/marketplace/hooks/use-market-posts";
import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import { useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import type { PostIntent } from "@/features/marketplace/types/commodity";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/shared/components/ui/carousel";
import { LoadingRegion, Skeleton } from "@/shared/components/ui/skeleton";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/** Placeholder cards shown while loading: one row of four. */
const SKELETON_CARDS = 4;

/** One row of four on wide screens, two on tablets, one on phones. */
const GRID_CLASS = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4";

/** Placeholder cards laid out like the grid, so nothing jumps when listings arrive. */
function HomeListingsSkeleton() {
  const { t } = useLanguage();
  return (
    <LoadingRegion label={t("market.loadingListings")} className={GRID_CLASS}>
      {Array.from({ length: SKELETON_CARDS }, (_, index) => (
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
 * The newest open listing of each product category on the chosen side, with a way
 * into the full marketplace. Prices stay hidden until the visitor signs in.
 */
export function MarketBrowser() {
  const { showPrices, locked } = useShowPrices();
  const { savedIds, toggleSaved } = useSavedListings();
  const { t } = useLanguage();
  const [intent, setIntent] = useState<PostIntent>("sell");
  const tab = TABS.find((item) => item.intent === intent) ?? TABS[0];

  // The newest open listing of every product category on this side, fetched per category.
  const { posts: latest, isPending } = useLatestPerCategory(intent);

  return (
    <section
      id="market"
      className="page-container scroll-mt-20"
      aria-label={t("market.latestListings")}
    >
      {/*
        Buy or sell: with the hero at 80% of the screen, this strip takes the
        other 20%, so the first view is the hero and the choice, and the cards
        start below it on every screen. The buttons sit near its top, under the
        hero's arrow.
      */}
      <div className="flex min-h-[20dvh] items-start justify-center pb-6 pt-4 sm:pt-5">
        <div
          role="tablist"
          aria-label={t("tab.listings")}
          className="ank-toggle-glow flex w-fit rounded-full p-1"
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
      </div>

      <div role="tabpanel">
        {isPending ? (
          <HomeListingsSkeleton />
        ) : latest.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-t-border px-4 py-10 text-center text-sm text-t-muted">
            {t(tab.emptyKey)}
          </p>
        ) : (
          // key={intent}: switching Buy/Sell starts the carousel from the first card again.
          <Carousel
            key={intent}
            opts={{ align: "start", containScroll: "trimSnaps", dragFree: true }}
            aria-label={t("market.latestListings")}
            className="cursor-grab touch-pan-y active:cursor-grabbing"
          >
            <CarouselContent className="-ml-4 py-2">
              {latest.map((post) => (
                <CarouselItem
                  key={post.id}
                  className="min-w-0 basis-[85%] pl-4 sm:basis-1/2 lg:basis-1/4"
                >
                  <HomeListingCard
                    post={post}
                    showPrices={showPrices}
                    locked={locked}
                    saved={savedIds.includes(post.id)}
                    onToggleSave={toggleSaved}
                  />
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="-left-3 hidden border-t-border bg-t-surface text-t-ink sm:flex" />
            <CarouselNext className="-right-3 hidden border-t-border bg-t-surface text-t-ink sm:flex" />
          </Carousel>
        )}
      </div>

      <div className="mt-6 text-center">
        <Link
          to="/explore/offers"
          search={{ intent }}
          className="inline-flex items-center gap-0.5 text-sm font-medium capitalize text-t-muted transition-colors hover:text-t-primary"
        >
          {t("market.seeAllListings")}
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
