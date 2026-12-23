import { useSignedIn } from "@/features/auth/hooks/use-session";
import { useIsNewListing } from "@/features/marketplace/hooks/use-market-posts";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  MapPin,
  Package,
  Tag,
  Target,
  Truck,
} from "lucide-react";
import { useState } from "react";

import { NewRibbon } from "@/features/marketplace/components/new-ribbon";
import { PriceLock } from "@/features/marketplace/components/simple-home/price-lock";
import { maskPrice, useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import {
  formatPostedDate,
  formatPrice,
  productLabel,
  regionLabel,
  unitLabel,
} from "@/features/marketplace/lib/commodity-labels";
import { FALLBACK_IMAGE, listingFallback } from "@/features/marketplace/lib/fallback-images";
import { listingSummary } from "@/features/marketplace/lib/listing-summary";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";
import { formatNumber, translate } from "@/shared/i18n/translate";

/** "5,000 kg", or the free-text quantity the trader typed. */
export function quantityText(post: MarketPost) {
  if (post.quantityValue != null && post.quantityUnit)
    return `${formatNumber(post.quantityValue)} ${unitLabel(post.quantityUnit)}`;
  return post.quantity?.trim() || translate("card.notStated");
}

/**
 * A marketplace listing: photo with its type, the product, the terms that
 * matter for its side (price and stock for offers, need and delivery for
 * requests), who posted it, and one clear action.
 */
export function MarketListingCard({
  post,
  showPrices,
  saved = false,
  onToggleSave,
}: {
  post: MarketPost;
  showPrices: boolean;
  saved?: boolean;
  onToggleSave?: (id: string, categoryId?: string) => void;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const { locked } = useShowPrices();
  // Saving listings is for signed-in traders.
  const canSave = useSignedIn();
  const { t } = useLanguage();
  const selling = post.intent === "sell";
  const name = productLabel(post);
  // Grade and process: what tells one seller's lots apart.
  const { specs } = listingSummary(post);
  const location = post.region
    ? t("market.inEthiopia", { place: regionLabel(post.region) })
    : t("card.ethiopia");
  const price = maskPrice(
    formatPrice(post.priceAmount, post.priceUnit, post.priceCurrency),
    showPrices,
  );
  const onRequest = post.priceAmount == null || Number.isNaN(post.priceAmount);
  const verified = Boolean(post.verifiedSupplier || post.phoneVerified);
  const ended = post.status === "Expired" || post.status === "Closed";
  // Posted in the last 48 hours (and still open): the ribbon and the glowing border.
  const isNew = useIsNewListing(post.id);
  const fresh = !ended && isNew;

  const own = post.imageUrl && !failed.includes(post.imageUrl) ? post.imageUrl : undefined;
  const fallback = listingFallback(post);
  const photo = own ?? (fallback && !failed.includes(fallback) ? fallback : undefined);
  const isExample = !own && Boolean(photo) && photo !== FALLBACK_IMAGE.listing;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-t-border bg-t-surface shadow-[var(--ank-elev)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--ank-elev-hover)]",
        fresh && "ank-new-card",
      )}
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-t-soft">
        {photo && (
          <img
            key={photo}
            src={photo}
            alt={isExample ? "" : name}
            loading="lazy"
            decoding="async"
            onError={() => setFailed((list) => [...list, photo])}
            className={cn(
              "h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105",
              ended && "grayscale-[60%]",
            )}
          />
        )}
        {fresh && <NewRibbon label={t("latest.new")} />}
        {/* The ribbon takes the top-left corner (the save button the top-right), so on new listings the badges drop to the bottom. */}
        <div className={cn("absolute left-3 flex flex-wrap gap-1.5", fresh ? "bottom-3" : "top-3")}>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold uppercase tracking-wide shadow-sm",
              selling ? "text-t-primary" : "text-blue-700",
            )}
          >
            {selling ? (
              <Tag className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <Target className="h-3.5 w-3.5" aria-hidden />
            )}
            {t(selling ? "card.sellOffer" : "card.buyRequest")}
          </span>
          {post.status !== "Active" && (
            <span
              className={cn(
                "rounded-lg px-2.5 py-1 text-xs font-semibold shadow-sm",
                post.status === "Closing Soon"
                  ? "bg-t-cta text-white"
                  : "bg-slate-900/75 text-white",
              )}
            >
              {t(`status.${post.status}`)}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="line-clamp-2 font-display text-lg font-bold leading-snug text-t-ink">
          {/* The whole card opens the listing; the action buttons sit above this link. */}
          <Link
            to="/explore/offers/$postId"
            params={{ postId: post.id }}
            preload="intent"
            className="after:absolute after:inset-0 focus-visible:outline-none group-focus-within:underline"
          >
            {name}
          </Link>
        </h3>
        {specs && <p className="mt-1 truncate text-sm font-semibold text-t-ink/80">{specs}</p>}
        <p className="mt-1 flex items-center gap-1.5 text-sm text-t-muted">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="truncate">{location}</span>
        </p>

        {selling ? (
          <div className="mt-4 space-y-1.5">
            {locked ? (
              <PriceLock className="text-t-muted" />
            ) : onRequest ? (
              <p className="text-sm font-semibold text-t-muted">{t("card.priceOnRequest")}</p>
            ) : (
              <p className="text-xl font-bold text-t-primary">
                <span className="sr-only">{t("card.priceSr")}</span>
                {price}
              </p>
            )}
            {/* Its own line, so a long price can never squeeze it out. */}
            <p className="flex items-center gap-1.5 text-sm text-t-muted">
              <Package className="h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0 truncate">
                {t("card.availableValue", { value: "" })}
                <span className="text-t-ink">{quantityText(post)}</span>
              </span>
            </p>
          </div>
        ) : (
          <ul className="mt-3 space-y-1.5 text-sm text-t-muted">
            <li className="flex items-center gap-2">
              <Package className="h-4 w-4 shrink-0" aria-hidden />
              <span className="truncate">
                {t("card.requiredValue", { value: "" })}
                <span className="text-t-ink">{quantityText(post)}</span>
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Truck className="h-4 w-4 shrink-0" aria-hidden />
              <span className="truncate">
                {t("card.deliveryValue", { value: "" })}
                <span className="text-t-ink">{location}</span>
              </span>
            </li>
            <li className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
              <span className="truncate">
                {t("card.postedValue", { value: formatPostedDate(post.postedAt) })}
              </span>
            </li>
          </ul>
        )}

        <div className="mt-4 flex items-center gap-3 rounded-xl bg-t-soft/60 px-3 py-2.5">
          <span
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-t-primary/15 text-sm font-bold uppercase text-t-primary"
            aria-hidden
          >
            {post.displayName.trim().charAt(0) || "?"}
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-t-ink">
              <span className="truncate">{post.displayName}</span>
              {verified && (
                <BadgeCheck className="h-4 w-4 shrink-0 text-t-success" aria-label={t("card.verified")} />
              )}
            </p>
            <p className="text-xs text-t-muted">
              {t(
                post.publisherType === "buyer"
                  ? verified
                    ? "card.verifiedBuyer"
                    : "card.buyer"
                  : verified
                    ? "card.verifiedSupplier"
                    : "card.supplier",
              )}
            </p>
          </div>
        </div>

        <div className="mt-auto pt-4">
          <Link
            to="/explore/offers/$postId"
            params={{ postId: post.id }}
            preload="intent"
            tabIndex={-1}
            className={cn(
              "relative z-10 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors",
              selling
                ? "bg-t-primary text-white hover:bg-t-primary/90"
                : "border-2 border-t-primary text-t-primary hover:bg-t-primary/5",
            )}
          >
            {t("card.viewDetails")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>

      {canSave && onToggleSave && (
        <button
          type="button"
          aria-pressed={saved}
          aria-label={t(saved ? "card.removeNamed" : "card.saveNamed", { name })}
          onClick={() => onToggleSave(post.id, post.categoryId)}
          className={cn(
            "absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full shadow-sm backdrop-blur transition-transform hover:scale-105 active:scale-95",
            saved ? "bg-t-primary text-white" : "bg-white/90 text-t-ink hover:bg-white",
          )}
        >
          {saved ? (
            <BookmarkCheck className="h-4 w-4" aria-hidden />
          ) : (
            <Bookmark className="h-4 w-4" aria-hidden />
          )}
        </button>
      )}
    </article>
  );
}
