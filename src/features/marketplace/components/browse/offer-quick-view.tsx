import { useSignedIn } from "@/features/auth/hooks/use-session";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  MapPin,
  Truck,
} from "lucide-react";
import { useRef, type KeyboardEvent } from "react";

import { PriceLock } from "@/features/marketplace/components/simple-home/price-lock";
import { maskPrice, useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import {
  categoryLabel,
  displayOrNA,
  formatMoney,
  formatPostedDate,
  gradeDisplay,
  processLabel,
  transactionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import { listingSummary } from "@/features/marketplace/lib/listing-summary";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/shared/components/ui/sheet";
import { cn } from "@/shared/lib/utils";
import { listingFallback } from "@/features/marketplace/lib/fallback-images";
import { FallbackImage } from "@/shared/components/ui/fallback-image";

/**
 * A listing's key facts in a side panel, opened from the results so visitors
 * can compare listings without losing their place. Arrow keys (or the buttons)
 * step through the current results.
 */
export function OfferQuickView({
  posts,
  postId,
  onPostChange,
  onClose,
  showPrices,
  savedIds,
  onToggleSave,
}: {
  /** The results in their current order; previous and next follow it. */
  posts: MarketPost[];
  postId: string | undefined;
  onPostChange: (postId: string) => void;
  onClose: () => void;
  showPrices: boolean;
  savedIds: string[];
  onToggleSave: (postId: string) => void;
}) {
  // Saving listings is for signed-in traders.
  const canSave = useSignedIn();
  const index = postId ? posts.findIndex((post) => post.id === postId) : -1;
  const current = index >= 0 ? posts[index] : undefined;
  // Keep the last listing rendered while the panel animates closed.
  const lastShown = useRef<MarketPost | undefined>(undefined);
  if (current) lastShown.current = current;
  const post = current ?? lastShown.current;
  const previous = index > 0 ? posts[index - 1] : undefined;
  const next = index >= 0 && index < posts.length - 1 ? posts[index + 1] : undefined;

  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select")) return;
    const step = event.key === "ArrowRight" ? next : event.key === "ArrowLeft" ? previous : null;
    if (!step) return;
    event.preventDefault();
    onPostChange(step.id);
  };

  return (
    <Sheet open={!!current} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        onKeyDown={onKeyDown}
        className="theme-digital flex w-full flex-col gap-0 border-t-border bg-t-surface p-0 text-t-ink sm:max-w-md"
      >
        {post && (
          <>
            <SheetHeader className="shrink-0 space-y-1 border-b border-t-border px-5 py-4 pr-12 text-left">
              <p className="text-xs font-medium text-t-muted">
                {index >= 0 ? `Listing ${index + 1} of ${posts.length}` : "Listing"}
              </p>
              <SheetTitle className="font-display text-lg leading-6 text-t-ink">
                {post.productName}
              </SheetTitle>
              <SheetDescription className="text-xs text-t-muted">
                Quick view. Open the full listing to contact the{" "}
                {post.intent === "buy" ? "buyer" : "seller"}.
              </SheetDescription>
            </SheetHeader>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <QuickViewBody key={post.id} post={post} showPrices={showPrices} />
            </div>
            <div className="shrink-0 space-y-3 border-t border-t-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="flex gap-2">
                {canSave && (
                  <button
                    type="button"
                    onClick={() => onToggleSave(post.id)}
                    aria-pressed={savedIds.includes(post.id)}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-t-border px-4 text-sm font-semibold"
                  >
                    <Heart
                      className={cn(
                        "h-4 w-4 text-t-primary",
                        savedIds.includes(post.id) && "fill-current",
                      )}
                      aria-hidden
                    />
                    {savedIds.includes(post.id) ? "Saved" : "Save"}
                  </button>
                )}
                <Link
                  to="/explore/offers/$postId"
                  params={{ postId: post.id }}
                  search={true}
                  state={{ fromBrowse: true }}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-t-cta px-4 text-sm font-bold text-white"
                >
                  {post.intent === "buy" ? "View and send a quote" : "View and contact seller"}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={!previous}
                  onClick={() => previous && onPostChange(previous.id)}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-t-primary disabled:text-t-muted disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                  Previous
                </button>
                <span className="hidden text-[11px] text-t-muted sm:inline">Use ← → to browse</span>
                <button
                  type="button"
                  disabled={!next}
                  onClick={() => next && onPostChange(next.id)}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-t-primary disabled:text-t-muted disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function QuickViewBody({ post, showPrices }: { post: MarketPost; showPrices: boolean }) {
  const { quantity, location, availability, ready, publisher } = listingSummary(post);
  const postedOn = formatPostedDate(post.postedAt);
  // Visitors get no prices from the API: a sign-in prompt stands in.
  const { locked } = useShowPrices();
  const hasPrice = !locked && post.priceAmount != null && !Number.isNaN(post.priceAmount);
  const price = locked
    ? null
    : hasPrice
      ? maskPrice(formatMoney(post.priceAmount!, post.priceCurrency), showPrices)
      : "Price on request";
  const specs: [string, string][] = [
    ["Commodity", categoryLabel(post.categoryId)],
    ["Grade", gradeDisplay(post.grade)],
    ["Processing", processLabel(post.process)],
    ["Trade type", transactionLabel(post.transaction)],
    ["Packaging", displayOrNA(post.packaging)],
    ["Reference", post.reference],
  ];

  return (
    <div className="space-y-4 p-5">
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-t-primary/5">
        <FallbackImage
          src={post.imageUrl}
          fallback={listingFallback(post)}
          alt={post.productName}
          className="h-full w-full object-cover"
        />
        <span
          className={cn(
            "absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm",
            post.intent === "buy" ? "bg-blue-100 text-blue-800" : "bg-emerald-100 text-emerald-900",
          )}
        >
          {post.intent === "buy" ? "Buy request" : "Sell offer"}
        </span>
        {post.status !== "Active" && (
          <span
            className={cn(
              "absolute bottom-3 left-3 rounded-md px-2 py-1 text-xs font-medium text-white",
              post.status === "Closing Soon" ? "bg-amber-600/90" : "bg-slate-950/70",
            )}
          >
            {post.status}
          </span>
        )}
      </div>

      <p className="inline-flex items-center gap-1 text-sm font-medium text-t-ink/80">
        <MapPin className="h-4 w-4 text-t-primary" aria-hidden />
        {location}
      </p>

      <dl className="grid grid-cols-2 gap-3 rounded-xl bg-t-bg p-4">
        <div>
          <dt className="text-xs text-t-muted">
            {post.intent === "buy" ? "Target price" : "Price"}
          </dt>
          <dd className="mt-0.5 flex items-baseline gap-1">
            <span
              className={cn(
                "font-display font-bold tabular-nums",
                hasPrice ? "text-2xl" : "text-sm",
              )}
            >
              {price ?? <PriceLock className="text-t-muted" />}
            </span>
            {hasPrice && post.priceUnit && (
              <span className="text-xs text-t-muted">/ {post.priceUnit}</span>
            )}
          </dd>
        </div>
        <div className="text-right">
          <dt className="text-xs text-t-muted">{post.intent === "buy" ? "Needs" : "Quantity"}</dt>
          <dd className="mt-0.5 text-base font-semibold">{quantity}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-t-muted">
        {postedOn && (
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            Posted {postedOn}
          </span>
        )}
        {availability && (
          <span
            className={cn("inline-flex items-center gap-1", ready && "font-medium text-t-success")}
          >
            <Truck className="h-3.5 w-3.5" aria-hidden />
            {availability}
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          {post.verifiedSupplier && (
            <BadgeCheck className="h-3.5 w-3.5 text-t-success" aria-hidden />
          )}
          {publisher}
        </span>
      </div>

      <section aria-label="Specifications">
        <h3 className="text-sm font-semibold">Specifications</h3>
        <dl className="mt-2 divide-y divide-t-border text-sm">
          {specs.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-2">
              <dt className="text-t-muted">{label}</dt>
              <dd className="text-right font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {post.description && (
        <section aria-label="Description">
          <h3 className="text-sm font-semibold">Description</h3>
          <p className="mt-2 line-clamp-6 text-sm leading-6 text-t-muted">{post.description}</p>
        </section>
      )}
    </div>
  );
}
