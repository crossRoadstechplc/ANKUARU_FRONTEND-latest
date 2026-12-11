import { useSignedIn } from "@/features/auth/hooks/use-session";
import { useIsNewListing } from "@/features/marketplace/hooks/use-market-posts";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, ChevronRight, Clock, Eye, Heart, MapPin, Truck } from "lucide-react";

import { NewRibbon } from "@/features/marketplace/components/new-ribbon";
import { PriceLock } from "@/features/marketplace/components/simple-home/price-lock";
import { maskPrice, useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import { isSampleRecordId } from "@/shared/lib/demo-mode";
import { formatMoney, formatPostedDate } from "@/features/marketplace/lib/commodity-labels";
import { listingSummary } from "@/features/marketplace/lib/listing-summary";
import { cn } from "@/shared/lib/utils";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { listingFallback } from "@/features/marketplace/lib/fallback-images";
import { FallbackImage } from "@/shared/components/ui/fallback-image";

export function OffersListingCard({
  post,
  showPrices,
  saved,
  onSave,
  onQuickView,
  compare,
  listView = false,
}: {
  post: MarketPost;
  showPrices: boolean;
  saved: boolean;
  onSave: () => void;
  /** Opens the listing in a preview panel without leaving the results. */
  onQuickView?: () => void;
  listView?: boolean;
  /** Picking the listing for side-by-side comparison. */
  compare?: { selected: boolean; disabled: boolean; onToggle: () => void };
}) {
  // Visitors get no prices from the API: a sign-in prompt stands in.
  const { locked } = useShowPrices();
  // Saving listings is for signed-in traders.
  const canSave = useSignedIn();
  const hasPrice = !locked && post.priceAmount != null && !Number.isNaN(post.priceAmount);
  const priceAmount = locked
    ? null
    : hasPrice
      ? maskPrice(formatMoney(post.priceAmount!, post.priceCurrency), showPrices)
      : "Price on request";
  const { quantity, location, availability, specs, publisher } = listingSummary(post);
  const fresh = useIsNewListing(post.id);
  const postedOn = formatPostedDate(post.postedAt);

  return (
    <article
      className={cn(
        "group relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-t-border bg-t-surface shadow-sm transition-shadow hover:shadow-md",
        // Posted in the last 48 hours: a glowing, pulsing border.
        fresh && "ank-new-card",
      )}
    >
      <Link
        to="/explore/offers/$postId"
        params={{ postId: post.id }}
        // Carry the filters along and remember where the visitor came from,
        // so "Back to offers" returns to this exact view.
        search={true}
        state={{ fromBrowse: true }}
        preload="intent"
        className={cn(
          "flex min-w-0 flex-1 flex-col focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-t-primary",
          listView && "sm:flex-row",
        )}
      >
        <div
          className={cn(
            "relative aspect-[16/10] shrink-0 overflow-hidden bg-t-primary/5",
            listView && "sm:aspect-auto sm:w-56",
          )}
        >
          <FallbackImage
            src={post.imageUrl}
            fallback={listingFallback(post)}
            alt={post.productName}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {/* Posted in the last 48 hours: a ribbon across the corner. */}
          {fresh && <NewRibbon />}
          {/* The ribbon takes the top-left corner, so on new listings the badges drop to the bottom. */}
          <div
            className={cn(
              "absolute left-3 flex flex-wrap items-center gap-1.5",
              fresh ? "bottom-2" : "top-3",
            )}
          >
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm",
                post.intent === "buy"
                  ? "bg-blue-100 text-blue-800"
                  : "bg-emerald-100 text-emerald-900",
              )}
            >
              {post.intent === "buy" ? "Buy request" : "Sell offer"}
            </span>
            {fresh && post.status !== "Active" && <StatusBadge status={post.status} />}
          </div>
          {!fresh && post.status !== "Active" && (
            <StatusBadge status={post.status} className="absolute bottom-2 left-3" />
          )}
          {isSampleRecordId(post.id) && (
            <span className="absolute bottom-2 right-3 rounded-md bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-950 shadow-sm">
              Sample
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col px-3.5 pb-3 pt-3">
          <h3
            className="truncate font-display text-base font-semibold leading-5 tracking-tight text-t-ink"
            title={post.productName}
          >
            {post.productName}
          </h3>
          <p className="mt-1 inline-flex min-w-0 items-center gap-1 text-sm font-medium text-t-ink/80">
            <MapPin className="h-4 w-4 shrink-0 text-t-primary" aria-hidden />
            <span className="truncate">{location}</span>
          </p>
          <p className="mt-0.5 truncate text-xs leading-5 text-t-muted">
            {specs || post.productNameAm || "Agricultural commodity"}
          </p>
          {post.description && (
            <p className={listView ? "mt-2 line-clamp-2 text-sm text-t-muted" : "sr-only"}>
              {post.description}
            </p>
          )}
          <dl className="my-3 flex items-end justify-between gap-3 rounded-lg bg-t-bg px-3 py-2.5">
            <div className="min-w-0">
              <dt className="text-xs text-t-muted">
                {post.intent === "buy" ? "Target price" : "Price"}
              </dt>
              <dd className="mt-0.5 flex min-w-0 items-baseline gap-1">
                <span
                  className={cn(
                    "font-display font-bold tabular-nums text-t-ink",
                    hasPrice ? "text-xl leading-6" : "text-sm leading-6",
                  )}
                >
                  {priceAmount ?? <PriceLock className="text-t-muted" />}
                </span>
                {hasPrice && post.priceUnit && (
                  <span className="text-xs text-t-muted">/ {post.priceUnit}</span>
                )}
              </dd>
            </div>
            <div className="min-w-0 text-right">
              <dt className="text-xs text-t-muted">
                {post.intent === "buy" ? "Needs" : "Quantity"}
              </dt>
              <dd className="mt-0.5 break-words text-sm font-semibold leading-6 text-t-ink">
                {quantity}
              </dd>
            </div>
          </dl>
          <div className="mb-3 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-t-muted">
            {postedOn && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                Posted {postedOn}
              </span>
            )}
            {availability && (
              <span
                className={cn(
                  "inline-flex items-center gap-1",
                  availability === "Ready now" && "font-medium text-t-success",
                )}
              >
                <Truck className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {availability}
              </span>
            )}
          </div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
            <span
              className="inline-flex min-w-0 items-center gap-1 text-xs text-t-muted"
              title={post.displayName}
            >
              {post.verifiedSupplier && (
                <BadgeCheck className="h-4 w-4 shrink-0 text-t-success" aria-hidden />
              )}
              {publisher}
            </span>
            <span className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-t-primary/8 px-2.5 text-xs font-semibold text-t-primary group-hover:bg-t-primary group-hover:text-white">
              View details
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            </span>
          </div>
        </div>
      </Link>
      {compare && (
        <label
          className={cn(
            "flex min-h-10 items-center gap-2 border-t border-t-border px-3.5 text-xs font-medium",
            compare.disabled ? "cursor-not-allowed text-t-muted" : "cursor-pointer",
            compare.selected && "bg-t-primary/5 text-t-primary",
          )}
          title={compare.disabled ? "You can compare up to 4 listings" : undefined}
        >
          <input
            type="checkbox"
            checked={compare.selected}
            disabled={compare.disabled}
            onChange={compare.onToggle}
            className="h-4 w-4 accent-[var(--t-primary)]"
          />
          <span>Compare</span>
          <span className="sr-only">{post.productName}</span>
        </label>
      )}
      {canSave && (
        <button
          type="button"
          aria-label={
            saved ? `Remove ${post.productName} from saved listings` : `Save ${post.productName}`
          }
          aria-pressed={saved}
          onClick={onSave}
          className="absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full bg-white/95 text-t-primary shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary"
        >
          <Heart className={cn("h-4 w-4", saved && "fill-current")} aria-hidden />
        </button>
      )}
      {onQuickView && (
        <button
          type="button"
          onClick={onQuickView}
          aria-label={`Quick view of ${post.productName}`}
          className={cn(
            "absolute right-2.5 top-12 inline-flex h-8 items-center gap-1.5 rounded-full bg-white/95 px-2.5 text-xs font-semibold text-t-primary shadow-sm transition-opacity focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary",
            // On devices that hover, show it with the card; touch screens always show it.
            "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100",
          )}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden />
          <span aria-hidden>Quick view</span>
        </button>
      )}
    </article>
  );
}

function StatusBadge({ status, className }: { status: MarketPost["status"]; className?: string }) {
  return (
    <span
      className={cn(
        "rounded-md px-2 py-1 text-xs font-medium text-white",
        status === "Closing Soon" ? "bg-amber-600/90" : "bg-slate-950/70",
        className,
      )}
    >
      {status}
    </span>
  );
}
