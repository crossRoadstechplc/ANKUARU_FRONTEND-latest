import { Link } from "@tanstack/react-router";
import { ArrowRight, PackageSearch, Store } from "lucide-react";
import { useMemo, useState } from "react";

import { HomeListingCard } from "@/features/marketplace/components/simple-home/home-listing-card";
import { ListingGridSkeleton } from "@/features/marketplace/components/skeletons/listing-grid-skeleton";
import { useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import type { MarketPost, PostIntent } from "@/features/marketplace/types/commodity";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/shared/components/ui/carousel";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/** How many of the newest listings the home carousel holds (four show at a time on desktop). */
const HOME_LISTINGS = 12;

/** Buyers browse sell offers; sellers browse buy requests. */
const TABS = [
  {
    intent: "sell",
    labelKey: "nav.buy",
    icon: PackageSearch,
    empty: "No sell offers yet.",
  },
  { intent: "buy", labelKey: "nav.sell", icon: Store, empty: "No buy requests yet." },
] as const satisfies readonly {
  intent: PostIntent;
  labelKey: "nav.buy" | "nav.sell";
  icon: unknown;
  empty: string;
}[];

/**
 * The newest open listings, straight on the home page, with a way into the
 * full marketplace. Prices stay hidden until the visitor signs in.
 */
export function MarketBrowser({ posts, isPending }: { posts: MarketPost[]; isPending: boolean }) {
  const { showPrices } = useShowPrices();
  const { t } = useLanguage();
  const [intent, setIntent] = useState<PostIntent>("sell");
  const tab = TABS.find((item) => item.intent === intent) ?? TABS[0];

  const latest = useMemo(
    () =>
      posts
        .filter(
          (post) =>
            post.intent === intent && (post.status === "Active" || post.status === "Closing Soon"),
        )
        .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
        .slice(0, HOME_LISTINGS),
    [posts, intent],
  );

  return (
    <section
      id="market"
      className="mx-auto max-w-5xl scroll-mt-20 px-5 pb-4 pt-8 sm:px-8 sm:pt-10"
      aria-labelledby="market-heading"
    >
      <h2
        id="market-heading"
        className="text-center font-display text-3xl font-bold tracking-tight text-t-ink sm:text-4xl lg:text-5xl"
      >
        {t("market.titleBefore")}
        <span className="italic text-t-primary">{t("market.titleAccent")}</span>
        {t("market.titleAfter")}
      </h2>

      <div
        role="tablist"
        aria-label="Listings"
        className="mx-auto mt-5 flex w-fit rounded-full border border-t-border bg-t-surface p-1 shadow-sm"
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

      <div className="mt-3" role="tabpanel">
        {isPending ? (
          <ListingGridSkeleton count={4} className="sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4" />
        ) : latest.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-t-border px-4 py-10 text-center text-sm text-t-muted">
            {tab.empty}
          </p>
        ) : (
          // A fresh carousel per tab, so switching tabs starts from the first listing.
          <Carousel key={intent} opts={{ align: "start" }} aria-label="Latest listings">
            <CarouselContent className="-ml-4">
              {latest.map((post) => (
                <CarouselItem
                  key={post.id}
                  // Room above and below so card shadows and the hover lift are not clipped.
                  className="basis-[80%] py-2 pl-4 min-[480px]:basis-[60%] sm:basis-[45%] md:basis-1/3 lg:basis-1/4"
                >
                  <HomeListingCard post={post} showPrices={showPrices} />
                </CarouselItem>
              ))}
            </CarouselContent>
            {latest.length > 1 && (
              <div className="mt-2 flex justify-center gap-2 sm:justify-end">
                <CarouselPrevious className="static h-9 w-9 translate-y-0 border-t-border bg-t-surface text-t-ink hover:bg-t-soft" />
                <CarouselNext className="static h-9 w-9 translate-y-0 border-t-border bg-t-surface text-t-ink hover:bg-t-soft" />
              </div>
            )}
          </Carousel>
        )}
      </div>

      <div className="mt-4 text-center">
        <Link
          to="/explore/offers"
          search={{ intent }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-t-primary hover:underline"
        >
          View all listings
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
