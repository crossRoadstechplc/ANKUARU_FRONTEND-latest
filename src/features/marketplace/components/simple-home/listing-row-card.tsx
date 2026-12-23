import { useSignedIn } from "@/features/auth/hooks/use-session";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, Bookmark, BookmarkCheck, Clock3, MapPin, Package } from "lucide-react";
import { useState } from "react";

import { PriceLock } from "@/features/marketplace/components/simple-home/price-lock";
import { useIsNewListing } from "@/features/marketplace/hooks/use-market-posts";
import { maskPrice, useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import { listingFallback } from "@/features/marketplace/lib/fallback-images";
import {
  categoryLabel,
  formatPostedDate,
  formatPrice,
  formatQuantity,
  gradeDisplay,
  processLabel,
  regionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

const STATUS_STYLE: Record<MarketPost["status"], string> = {
  Active: "bg-t-success/10 text-t-success",
  "Closing Soon": "bg-t-cta text-white",
  Expired: "bg-slate-900/75 text-white",
  Closed: "bg-slate-900/75 text-white",
};

/** The list-view card: photo on the left, everything else in one wide row beside it. */
export function ListingRowCard({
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
  const price = maskPrice(
    formatPrice(post.priceAmount, post.priceUnit, post.priceCurrency),
    showPrices,
  );
  const quantity =
    post.quantityValue != null && post.quantityUnit
      ? `${post.quantityValue} ${post.quantityUnit}`
      : formatQuantity(post);
  const own = post.imageUrl && !failed.includes(post.imageUrl) ? post.imageUrl : undefined;
  const fallback = listingFallback(post);
  const photo = own ?? (fallback && !failed.includes(fallback) ? fallback : undefined);
  const ended = post.status === "Expired" || post.status === "Closed";
  const fresh = useIsNewListing(post.id) && !ended;
  const specs = [
    post.grade ? gradeDisplay(post.grade) : null,
    post.process ? processLabel(post.process) : null,
  ].filter(Boolean);

  return (
    <div className="group relative">
      <Link
        to="/explore/offers/$postId"
        params={{ postId: post.id }}
        preload="intent"
        className="flex overflow-hidden rounded-2xl border border-t-border bg-t-surface transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
      >
        <div className="relative w-28 shrink-0 overflow-hidden bg-t-soft sm:w-48 lg:w-56">
          {photo ? (
            <img
              key={photo}
              src={photo}
              alt={own ? post.productName : ""}
              loading="lazy"
              decoding="async"
              onError={() => setFailed((list) => [...list, photo])}
              className={cn(
                "absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110",
                ended && "grayscale-[60%]",
              )}
            />
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 font-semibold",
                  STATUS_STYLE[post.status],
                )}
              >
                {t(`status.${post.status}`)}
              </span>
              <span className="rounded-full bg-t-soft px-2.5 py-0.5 font-semibold text-t-primary">
                {categoryLabel(post.categoryId)}
              </span>
              {fresh && (
                <span className="rounded-full bg-t-primary px-2.5 py-0.5 font-bold uppercase tracking-wide text-white">
                  {t("latest.new")}
                </span>
              )}
            </div>
            <h3 className="mt-2 line-clamp-1 pr-20 font-display text-lg font-bold text-t-ink sm:text-xl">
              {post.productName}
            </h3>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-t-muted">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden />
                {post.region ? regionLabel(post.region) : t("card.ethiopia")}
              </span>
              <span className="inline-flex items-center gap-1">
                <Package className="h-3.5 w-3.5" aria-hidden />
                {quantity}
              </span>
              {specs.length > 0 && <span className="hidden sm:inline">{specs.join(" · ")}</span>}
            </p>
            <p className="mt-1 flex items-center gap-1 truncate text-xs text-t-muted">
              {post.displayName}
              {(post.verifiedSupplier || post.phoneVerified) && (
                <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-t-success" aria-label={t("card.verified")} />
              )}
              <span className="opacity-50">·</span>
              <Clock3 className="h-3 w-3 shrink-0" aria-hidden />
              {formatPostedDate(post.postedAt)}
            </p>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
            {locked ? (
              <PriceLock className="text-xs text-t-muted" />
            ) : (
              <p className="text-xl font-bold text-t-ink sm:text-2xl">
                <span className="sr-only">{t("card.priceLabel")} </span>
                {price}
              </p>
            )}
            <span className="rounded-full bg-t-cta px-4 py-2 text-xs font-semibold text-white transition-transform group-hover:scale-105 sm:text-sm">
              {t("card.viewDetails")}
            </span>
          </div>
        </div>
      </Link>

      {canSave && onToggleSave && (
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? `Remove ${post.productName} from saved` : `Save ${post.productName}`}
          onClick={() => onToggleSave(post.id, post.categoryId)}
          className={cn(
            "absolute right-3 top-3 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold shadow-sm transition-all hover:scale-105 active:scale-95",
            saved ? "bg-t-primary text-white" : "border border-t-border bg-t-surface text-t-ink",
          )}
        >
          {saved ? (
            <BookmarkCheck className="h-4 w-4" aria-hidden />
          ) : (
            <Bookmark className="h-4 w-4" aria-hidden />
          )}
          <span className="hidden sm:inline">{saved ? t("card.saved") : t("card.save")}</span>
        </button>
      )}
    </div>
  );
}
