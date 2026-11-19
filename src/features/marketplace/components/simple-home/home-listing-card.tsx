import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, MapPin, Package, Tag, Target } from "lucide-react";
import { useState } from "react";

import { quantityText } from "@/features/marketplace/components/browse/market-listing-card";
import { PriceLock } from "@/features/marketplace/components/simple-home/price-lock";
import { maskPrice, useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import {
  formatPrice,
  productLabel,
  regionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import { listingFallback } from "@/features/marketplace/lib/fallback-images";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { cn } from "@/shared/lib/utils";

/**
 * A listing teaser for the home page: enough to spark interest (photo, what it is,
 * where, whether the trader is verified) while the price and the trade details wait
 * behind "View details", which brings visitors into the platform.
 */
export function HomeListingCard({ post, showPrices }: { post: MarketPost; showPrices: boolean }) {
  const [failed, setFailed] = useState<string[]>([]);
  const { locked } = useShowPrices();
  const selling = post.intent === "sell";
  const name = productLabel(post);
  const own = post.imageUrl && !failed.includes(post.imageUrl) ? post.imageUrl : undefined;
  const fallback = listingFallback(post.categoryId);
  const photo = own ?? (fallback && !failed.includes(fallback) ? fallback : undefined);
  const verified = Boolean(post.verifiedSupplier || post.phoneVerified);
  const onRequest = post.priceAmount == null || Number.isNaN(post.priceAmount);

  return (
    <Link
      to="/explore/offers/$postId"
      params={{ postId: post.id }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-t-border bg-t-surface shadow-[var(--ank-elev)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-t-soft to-t-bg">
        {photo && (
          <img
            key={photo}
            src={photo}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFailed((list) => [...list, photo])}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        )}
        <span
          className={cn(
            "absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-sm font-bold uppercase tracking-wide shadow-sm",
            selling ? "text-t-primary" : "text-blue-700",
          )}
        >
          {selling ? (
            <Tag className="h-4 w-4" aria-hidden />
          ) : (
            <Target className="h-4 w-4" aria-hidden />
          )}
          {selling ? "Sell offer" : "Buy request"}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 font-display text-xl font-bold text-t-ink">{name}</h3>
        <p className="mt-1.5 flex items-center gap-1.5 text-[15px] text-t-muted">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden />
          <span className="truncate">
            {post.region ? `${regionLabel(post.region)}, Ethiopia` : "Ethiopia"}
          </span>
          {verified && (
            <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-t-primary">
              <BadgeCheck className="h-4 w-4" aria-hidden />
              Verified
            </span>
          )}
        </p>

        {/* How much is on offer (or wanted): a reason to look closer. */}
        <p className="mt-1.5 flex items-center gap-1.5 text-[15px] text-t-muted">
          <Package className="h-4 w-4 shrink-0" aria-hidden />
          <span className="min-w-0 truncate">
            {selling ? "Available" : "Required"}:{" "}
            <span className="font-semibold text-t-ink">{quantityText(post)}</span>
          </span>
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          {locked ? (
            <PriceLock className="text-t-muted" />
          ) : onRequest ? (
            <span className="text-[15px] font-semibold text-t-muted">Price on request</span>
          ) : (
            <span className="text-lg font-bold text-t-ink">
              {maskPrice(
                formatPrice(post.priceAmount, post.priceUnit, post.priceCurrency),
                showPrices,
              )}
            </span>
          )}
          <span className="inline-flex shrink-0 items-center gap-1 text-[15px] font-semibold text-t-primary">
            View details
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </span>
        </div>
      </div>
    </Link>
  );
}
