import { Link } from "@tanstack/react-router";
import { BadgeCheck, Bookmark, BookmarkCheck, MapPin, Package } from "lucide-react";
import { useState } from "react";

import { PriceLock } from "@/features/marketplace/components/simple-home/price-lock";
import { maskPrice, useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import {
  formatPrice,
  formatQuantity,
  regionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { CATEGORY_PHOTO } from "@/features/marketplace/lib/category-emoji";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";
import { CategoryGlyph } from "@/features/marketplace/components/category-icon";

type CardProps = {
  post: MarketPost;
  showPrices: boolean;
  /** Pass both to show the save heart. */
  saved?: boolean;
  onToggleSave?: (id: string) => void;
  /** `compact` for dense grids next to a filter column. */
  size?: "regular" | "compact";
};

/** The home-style listing card: real photo on top, emoji tile, big price and a clear action. */
export function ListingPhotoCard({
  post,
  showPrices,
  saved = false,
  onToggleSave,
  size = "regular",
}: CardProps) {
  const [failed, setFailed] = useState<string[]>([]);
  const { locked } = useShowPrices();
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
  const fallback = CATEGORY_PHOTO[post.categoryId];
  const photo = own ?? (fallback && !failed.includes(fallback) ? fallback : undefined);
  const isExample = !own && Boolean(photo);
  const compact = size === "compact";
  const ended = post.status === "Expired" || post.status === "Closed";

  return (
    <div className="group relative h-full">
      <Link
        to="/explore/offers/$postId"
        params={{ postId: post.id }}
        preload="intent"
        className={cn(
          "flex h-full flex-col overflow-hidden border border-t-border bg-t-surface transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary",
          compact ? "rounded-2xl" : "rounded-3xl",
        )}
      >
        <div
          className={cn(
            "relative overflow-hidden bg-gradient-to-br from-t-soft to-t-bg",
            compact ? "aspect-[16/10]" : "aspect-[4/3]",
          )}
        >
          {photo ? (
            <img
              key={photo}
              src={photo}
              alt={isExample ? "" : post.productName}
              loading="lazy"
              decoding="async"
              onError={() => setFailed((list) => [...list, photo])}
              className={cn(
                "h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110",
                ended && "grayscale-[60%]",
              )}
            />
          ) : (
            <div className="grid h-full place-items-center text-7xl opacity-80" aria-hidden>
              <CategoryGlyph id={post.categoryId} tinted />
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/40 to-transparent" />
          <StatusBadge status={post.status} />
          {isExample && (
            <span className="absolute bottom-3 right-3 rounded-md bg-black/50 px-2 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur">
              {t("card.examplePhoto")}
            </span>
          )}
        </div>

        <div
          className={cn(
            "relative flex flex-1 flex-col",
            compact ? "px-4 pb-4" : "px-5 pb-5 sm:px-6 sm:pb-6",
          )}
        >
          <span
            className={cn(
              "flex items-center justify-center rounded-2xl border-4 border-t-surface bg-t-soft shadow-sm transition-transform duration-300 group-hover:-rotate-6",
              compact ? "-mt-6 h-11 w-11 text-xl" : "-mt-7 h-14 w-14 text-3xl",
            )}
            aria-hidden
          >
            <CategoryGlyph id={post.categoryId} tinted />
          </span>
          <h3
            className={cn(
              "line-clamp-2 font-display font-bold text-t-ink",
              compact ? "mt-2 text-lg leading-snug" : "mt-3 text-xl sm:text-2xl",
            )}
          >
            {post.productName}
          </h3>
          <p className="mt-1 flex items-center gap-1 text-sm text-t-muted">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {post.region ? regionLabel(post.region) : "Ethiopia"}
            <span className="opacity-50">·</span>
            <Package className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{quantity}</span>
          </p>
          <p className="mt-1 flex items-center gap-1 truncate text-xs text-t-muted">
            {post.displayName}
            {(post.verifiedSupplier || post.phoneVerified) && (
              <BadgeCheck className="h-3.5 w-3.5 text-t-success" aria-label="Verified" />
            )}
          </p>
          <div
            className={cn(
              "mt-auto flex flex-wrap items-end justify-between gap-2",
              compact ? "pt-3" : "pt-5",
            )}
          >
            {locked ? (
              <PriceLock className={cn("text-t-muted", compact && "text-xs")} />
            ) : (
              <p
                className={cn("font-bold text-t-ink", compact ? "text-lg" : "text-xl sm:text-2xl")}
              >
                <span className="sr-only">Price: </span>
                {price}
              </p>
            )}
            <span
              className={cn(
                "rounded-full bg-t-cta font-semibold text-white transition-transform group-hover:scale-105",
                compact ? "px-3.5 py-1.5 text-xs" : "px-5 py-2.5 text-sm",
              )}
            >
              {t("card.viewDetails")}
            </span>
          </div>
        </div>
      </Link>
      {onToggleSave && (
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? `Remove ${post.productName} from saved` : `Save ${post.productName}`}
          onClick={() => onToggleSave(post.id)}
          className={cn(
            "absolute left-3 top-3 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold shadow-sm backdrop-blur transition-all hover:scale-105 active:scale-95",
            saved ? "bg-t-primary text-white" : "bg-white/90 text-t-ink hover:bg-white",
          )}
        >
          {saved ? (
            <BookmarkCheck className="h-4 w-4" aria-hidden />
          ) : (
            <Bookmark className="h-4 w-4" aria-hidden />
          )}
          {saved ? t("card.saved") : t("card.save")}
        </button>
      )}
    </div>
  );
}

const STATUS_STYLE: Record<
  MarketPost["status"],
  { label: string; className: string; dot: string }
> = {
  Active: { label: "Active", className: "bg-white/95 text-t-success", dot: "bg-t-success" },
  "Closing Soon": { label: "Closing soon", className: "bg-t-cta text-white", dot: "bg-white" },
  Expired: { label: "Expired", className: "bg-slate-900/75 text-white", dot: "bg-red-400" },
  Closed: { label: "Closed", className: "bg-slate-900/75 text-white", dot: "bg-slate-300" },
};

/** Whether the listing is still open: Active, Closing soon, Expired or Closed. */
function StatusBadge({ status }: { status: MarketPost["status"] }) {
  const style = STATUS_STYLE[status];
  const { t } = useLanguage();
  return (
    <span
      className={cn(
        "absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold shadow-sm backdrop-blur",
        style.className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} aria-hidden />
      {t(`status.${status}`)}
    </span>
  );
}
