import { useSignedIn } from "@/features/auth/hooks/use-session";
import { useIsNewListing } from "@/features/marketplace/hooks/use-market-posts";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, Bookmark, BookmarkCheck, MapPin, Package, Tag, Target } from "lucide-react";
import { useState } from "react";

import { quantityText } from "@/features/marketplace/components/browse/market-listing-card";
import { NewRibbon } from "@/features/marketplace/components/new-ribbon";
import { PriceLock } from "@/features/marketplace/components/simple-home/price-lock";
import { maskPrice } from "@/features/marketplace/hooks/use-show-prices";
import {
  formatPrice,
  productLabel,
  regionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import { listingFallback } from "@/features/marketplace/lib/fallback-images";
import { listingSummary } from "@/features/marketplace/lib/listing-summary";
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
  onToggleSave: (id: string, categoryId?: string) => void;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  // Saving listings is for signed-in traders.
  const canSave = useSignedIn();
  const { t } = useLanguage();
  const selling = post.intent === "sell";
  const name = productLabel(post);
  // Grade and process: what tells one seller's lots apart.
  const { specs } = listingSummary(post);
  const own = post.imageUrl && !failed.includes(post.imageUrl) ? post.imageUrl : undefined;
  const fallback = listingFallback(post);
  const photo = own ?? (fallback && !failed.includes(fallback) ? fallback : undefined);
  const verified = Boolean(post.verifiedSupplier || post.phoneVerified);
  const onRequest = post.priceAmount == null || Number.isNaN(post.priceAmount);
  const fresh = useIsNewListing(post.id);

  return (
    // The save button sits beside the link, not inside it: a button may not live in a link.
    <div className="group relative h-full">
      <Link
        to="/explore/offers/$postId"
        params={{ postId: post.id }}
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-2xl border border-t-border bg-t-surface shadow-[var(--ank-elev)] transition-shadow duration-300 hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary",
          // Posted in the last 48 hours: a glowing, pulsing border.
          fresh && "ank-new-card",
        )}
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-t-soft">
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
          {/* Posted in the last 48 hours: a ribbon across the corner. */}
          {fresh && <NewRibbon label={t("latest.new")} />}
          <div
            className={cn(
              "absolute left-3 flex flex-wrap gap-1.5",
              // The ribbon takes the top-left corner, so the badges drop to the bottom.
              fresh ? "bottom-3" : "top-3",
            )}
          >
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
            {post.status === "Closing Soon" && (
              <span className="rounded-lg bg-t-cta px-3 py-1.5 text-sm font-semibold text-white shadow-sm">
                {t("status.Closing Soon")}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <h3 className="line-clamp-1 font-display text-xl font-semibold text-t-ink">{name}</h3>
          {specs && (
            <p className="mt-1 truncate text-[15px] font-semibold text-t-ink/80">{specs}</p>
          )}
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

          {/* Price on its own line, then the call to action across the card: nothing squeezed. */}
          <div className="mt-auto pt-4">
            <div className="flex flex-col gap-3 border-t border-t-border/70 pt-3.5">
              {locked ? (
                <PriceLock className="text-t-muted" />
              ) : onRequest ? (
                <span className="text-sm font-semibold text-t-muted">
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
              <span className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-t-primary/8 text-sm font-semibold text-t-primary transition-colors group-hover:bg-t-primary group-hover:text-white">
                {t("card.viewDetails")}
              </span>
            </div>
          </div>
        </div>
      </Link>
      {canSave && (
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? `Remove ${name} from saved` : `Save ${name}`}
          title={t(saved ? "card.saved" : "card.save")}
          onClick={() => onToggleSave(post.id, post.categoryId)}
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
      )}
    </div>
  );
}
