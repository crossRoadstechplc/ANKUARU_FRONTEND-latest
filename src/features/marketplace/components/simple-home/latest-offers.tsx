import { useIsNewListing } from "@/features/marketplace/hooks/use-market-posts";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, Clock3, Lock, MapPin } from "lucide-react";
import { useMemo, useState } from "react";

import { maskPrice, useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import {
  formatPostedDate,
  formatPrice,
  formatQuantity,
  regionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";
import { CategoryGlyph } from "@/features/marketplace/components/category-icon";

const COUNT = 6;

/**
 * The newest open listings on both sides of the market, most recent first, as a
 * compact list that refreshes with the market (every minute while the page is open).
 */
export function LatestOffers({ posts, isPending }: { posts: MarketPost[]; isPending: boolean }) {
  const { t } = useLanguage();
  const latest = useMemo(
    () =>
      posts
        .filter((p) => p.status === "Active" || p.status === "Closing Soon")
        .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
        .slice(0, COUNT),
    [posts],
  );

  if (!isPending && latest.length === 0) return null;

  return (
    <section
      className="mx-auto mt-16 max-w-6xl px-4 sm:mt-24 sm:px-5"
      aria-labelledby="latest-offers"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
        <div>
          <h2 id="latest-offers" className="font-display text-2xl font-bold text-t-ink sm:text-4xl">
            {t("latest.title")}
          </h2>
          <p className="mt-1 inline-flex items-center gap-2 text-sm text-t-muted">
            <span className="relative flex h-2 w-2" aria-hidden>
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-t-success opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-t-success" />
            </span>
            {t("latest.live")}
          </p>
        </div>
        <Link
          to="/explore/offers"
          search={{ sort: "newest" }}
          className="text-sm font-semibold text-t-primary hover:underline"
        >
          {t("latest.seeAll")}
        </Link>
      </div>

      {isPending ? (
        <div className="grid gap-3 md:grid-cols-2" role="status">
          <span className="sr-only">Loading latest offers</span>
          {Array.from({ length: COUNT }, (_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-t-soft" />
          ))}
        </div>
      ) : (
        <ul role="list" className="grid gap-3 md:grid-cols-2">
          {latest.map((post) => (
            <li key={post.id}>
              <OfferRow post={post} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function OfferRow({ post }: { post: MarketPost }) {
  const [failed, setFailed] = useState(false);
  const { showPrices, locked } = useShowPrices();
  const { t } = useLanguage();
  const price = maskPrice(
    formatPrice(post.priceAmount, post.priceUnit, post.priceCurrency),
    showPrices,
  );
  const quantity =
    post.quantityValue != null && post.quantityUnit
      ? `${post.quantityValue} ${post.quantityUnit}`
      : formatQuantity(post);
  const fresh = useIsNewListing(post.id);

  return (
    <Link
      to="/explore/offers/$postId"
      params={{ postId: post.id }}
      preload="intent"
      className="group flex items-center gap-3 rounded-2xl border border-t-border bg-t-surface p-2.5 pr-3 sm:gap-4 sm:p-3 sm:pr-4 transition-all hover:-translate-y-0.5 hover:border-t-primary/40 hover:shadow-[var(--ank-elev)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary"
    >
      <span className="relative grid h-14 w-14 shrink-0 sm:h-16 sm:w-16 place-items-center overflow-hidden rounded-xl bg-t-soft text-2xl">
        {post.imageUrl && !failed ? (
          <img
            src={post.imageUrl}
            alt=""
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <CategoryGlyph id={post.categoryId} tinted />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-semibold text-t-ink">{post.productName}</span>
          {fresh && (
            <span className="shrink-0 rounded-full bg-t-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              {t("latest.new")}
            </span>
          )}
        </span>
        <span className="mt-0.5 flex items-center gap-1 truncate text-xs text-t-muted">
          <MapPin className="h-3 w-3 shrink-0" aria-hidden />
          {post.region ? regionLabel(post.region) : "Ethiopia"}
          <span className="opacity-50">·</span>
          <span className="truncate">{post.displayName}</span>
          {(post.verifiedSupplier || post.phoneVerified) && (
            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-t-success" aria-label="Verified" />
          )}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 font-semibold",
              post.intent === "sell" ? "bg-t-primary/10 text-t-primary" : "bg-t-cta/10 text-t-cta",
            )}
          >
            {post.intent === "sell" ? t("latest.forSale") : t("latest.wanted")}
          </span>
          <span className="text-t-muted">{quantity}</span>
        </span>
      </span>

      <span className="shrink-0 text-right">
        {locked ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-t-muted">
            <Lock className="h-3.5 w-3.5" aria-hidden />
            <span className="sm:hidden">{t("card.priceLockedShort")}</span>
            <span className="hidden sm:inline">{t("card.priceLocked")}</span>
          </span>
        ) : (
          <span className="block text-base font-bold text-t-ink sm:text-lg">
            <span className="sr-only">Price: </span>
            {price}
          </span>
        )}
        <span className="mt-1 inline-flex items-center gap-1 text-xs text-t-muted">
          <Clock3 className="h-3 w-3" aria-hidden />
          {formatPostedDate(post.postedAt)}
        </span>
      </span>
    </Link>
  );
}
