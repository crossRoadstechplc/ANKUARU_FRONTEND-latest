import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  MapPin,
  Package,
  Tag,
  Target,
} from "lucide-react";
import { useState } from "react";

import { quantityText } from "@/features/marketplace/components/browse/market-listing-card";
import { PriceLock } from "@/features/marketplace/components/simple-home/price-lock";
import { maskPrice } from "@/features/marketplace/hooks/use-show-prices";
import {
  formatPrice,
  isNewListing,
  productLabel,
  regionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import { FALLBACK_IMAGE, listingFallback } from "@/features/marketplace/lib/fallback-images";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/**
 * A listing teaser for the home page: enough to spark interest (photo, what it is,
 * where, whether the trader is verified) while the price and the trade details wait
 * behind "View details", which brings visitors into the platform.
 */
export function HomeListingCard({
  post,
  showPrices,
  locked,
  saved,
  onToggleSave,
}: {
  post: MarketPost;
  showPrices: boolean;
  /** True for visitors: prices wait behind sign-in. */
  locked: boolean;
  saved: boolean;
  onToggleSave: (id: string) => void;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const { t } = useLanguage();
  const selling = post.intent === "sell";
  const name = productLabel(post);
  const own = post.imageUrl && !failed.includes(post.imageUrl) ? post.imageUrl : undefined;
  const fallback = listingFallback(post.categoryId);
  const photo = own ?? (fallback && !failed.includes(fallback) ? fallback : undefined);
  // A category stock photo, not the trader's own: say so, so nobody mistakes it for the goods.
  const isExample = !own && Boolean(photo) && photo !== FALLBACK_IMAGE.listing;
  const verified = Boolean(post.verifiedSupplier || post.phoneVerified);
  const onRequest = post.priceAmount == null || Number.isNaN(post.priceAmount);

  return (
    // The save button sits beside the link, not inside it: a button may not live in a link.
    <div className="group relative h-full">
      <Link
        to="/explore/offers/$postId"
        params={{ postId: post.id }}
        className="flex h-full flex-col overflow-hidden rounded-2xl border border-t-border bg-t-surface shadow-[var(--ank-elev)] transition-shadow duration-300 hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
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
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-sm font-semibold shadow-sm",
                selling ? "text-t-primary" : "text-t-cta",
              )}
            >
              {selling ? (
                <Tag className="h-4 w-4" aria-hidden />
              ) : (
                <Target className="h-4 w-4" aria-hidden />
              )}
              {t(selling ? "card.sellOffer" : "card.buyRequest")}
            </span>
            {/* Posted in the last 48 hours. */}
            {isNewListing(post.postedAt) && (
              <span className="rounded-lg bg-t-success px-3 py-1.5 text-sm font-semibold text-white shadow-sm">
                {t("latest.new")}
              </span>
            )}
            {post.status === "Closing Soon" && (
              <span className="rounded-lg bg-t-cta px-3 py-1.5 text-sm font-semibold text-white shadow-sm">
                {t("status.Closing Soon")}
              </span>
            )}
          </div>
          {isExample && (
            <span className="absolute bottom-2 right-2 rounded-md bg-black/50 px-2 py-0.5 text-xs font-medium text-white/90 backdrop-blur">
              {t("card.examplePhoto")}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4">
          <h3 className="line-clamp-1 font-display text-xl font-semibold text-t-ink">{name}</h3>
          <p className="mt-1.5 flex items-center gap-1.5 text-[15px] text-t-muted">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">
              {post.region
                ? `${regionLabel(post.region)}, ${t("card.ethiopia")}`
                : t("card.ethiopia")}
            </span>
            {verified && (
              <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-t-success">
                <BadgeCheck className="h-4 w-4" aria-hidden />
                {t("card.verified")}
              </span>
            )}
          </p>

          {/* How much is on offer (or wanted): a reason to look closer. */}
          <p className="mt-1.5 flex items-center gap-1.5 text-[15px] text-t-muted">
            <Package className="h-4 w-4 shrink-0" aria-hidden />
            <span className="min-w-0 truncate">
              {t(selling ? "card.available" : "card.required")}:{" "}
              <span className="font-semibold text-t-ink">{quantityText(post)}</span>
            </span>
          </p>

          <div className="mt-auto flex items-center justify-between gap-3 pt-4">
            {locked ? (
              <PriceLock className="text-t-muted" />
            ) : onRequest ? (
              <span className="text-[15px] font-semibold text-t-muted">
                {t("card.priceOnRequest")}
              </span>
            ) : (
              <span className="text-lg font-bold text-t-primary">
                {maskPrice(
                  formatPrice(post.priceAmount, post.priceUnit, post.priceCurrency),
                  showPrices,
                )}
              </span>
            )}
            <span className="inline-flex shrink-0 items-center gap-1 text-[15px] font-semibold text-t-primary">
              {t("card.viewDetails")}
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </span>
          </div>
        </div>
      </Link>
      <button
        type="button"
        aria-pressed={saved}
        aria-label={saved ? `Remove ${name} from saved` : `Save ${name}`}
        title={t(saved ? "card.saved" : "card.save")}
        onClick={() => onToggleSave(post.id)}
        className={cn(
          "absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full shadow-sm transition-all active:scale-90",
          saved ? "bg-t-primary text-white" : "bg-white/95 text-t-ink hover:bg-white",
        )}
      >
        {saved ? (
          <BookmarkCheck className="h-5 w-5" aria-hidden />
        ) : (
          <Bookmark className="h-5 w-5" aria-hidden />
        )}
      </button>
    </div>
  );
}
