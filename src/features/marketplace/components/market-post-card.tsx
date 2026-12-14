import { useIsNewListing } from "@/features/marketplace/hooks/use-market-posts";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, BadgeCheck, MapPin } from "lucide-react";
import {
  formatPrice,
  formatQuantity,
  gradeDisplay,
  regionLabel,
  processLabel,
  formatAvailableDate,
  formatPostedAt,
  unitLabel,
} from "@/features/marketplace/lib/commodity-labels";
import { NewRibbon } from "@/features/marketplace/components/new-ribbon";
import { maskPrice, useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import { useLanguage } from "@/shared/i18n/use-language";
import { isSampleRecordId } from "@/shared/lib/demo-mode";
import { cn } from "@/shared/lib/utils";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { listingFallback } from "@/features/marketplace/lib/fallback-images";
import { FallbackImage } from "@/shared/components/ui/fallback-image";
import { dateFormat, formatNumber } from "@/shared/i18n/translate";

type MarketPostCardProps = {
  post: MarketPost;
  showPrices?: boolean;
  variant?: "media" | "catalog";
  detailed?: boolean;
  compact?: boolean;
};

export function MarketPostCard({
  post,
  showPrices = true,
  variant = "media",
  detailed = false,
  compact = false,
}: MarketPostCardProps) {
  // Visitors get no prices from the API: a sign-in prompt stands in.
  const { locked } = useShowPrices();
  const { t } = useLanguage();
  const price = locked
    ? t("card.priceLocked")
    : maskPrice(formatPrice(post.priceAmount, post.priceUnit, post.priceCurrency), showPrices);
  const quantity =
    post.quantityValue != null && post.quantityUnit
      ? `${formatNumber(post.quantityValue)} ${unitLabel(post.quantityUnit)}`
      : formatQuantity(post);
  // Posted in the last 48 hours: a ribbon across the photo's corner.
  const fresh = useIsNewListing(post.id);

  if (variant === "catalog") {
    return (
      <Link
        to="/explore/offers/$postId"
        params={{ postId: post.id }}
        preload="intent"
        className="group flex h-full flex-col overflow-hidden rounded-lg border border-t-border bg-t-surface transition-colors hover:border-t-primary/40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
      >
        <div className="relative aspect-[5/3] overflow-hidden bg-t-bg">
          {fresh && <NewRibbon />}
          <FallbackImage
            src={post.imageUrl}
            fallback={listingFallback(post)}
            alt={post.productName}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="flex flex-1 flex-col p-4">
          <p className="text-xs text-t-muted">
            {t(post.intent === "buy" ? "card.buyRequest" : "card.sellOffer")}
            {post.status !== "Active" && ` · ${t(`status.${post.status}`)}`}
            {isSampleRecordId(post.id) && ` · ${t("card.sample")}`}
          </p>
          <h3 className="mt-1 text-base font-semibold leading-snug text-t-ink group-hover:underline">
            {post.productName}
          </h3>
          <p className="mt-1 text-sm text-t-muted">
            {post.region ? regionLabel(post.region) : t("card.ethiopia")}
          </p>
          <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pt-4 text-sm">
            <p className="font-semibold text-t-ink">
              <span className="sr-only">{t("card.priceSr")}</span>
              {price}
            </p>
            <p className="text-t-muted">
              <span className="sr-only">{t("card.quantitySr")}</span>
              {quantity}
            </p>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to="/explore/offers/$postId"
      params={{ postId: post.id }}
      preload="intent"
      className={cn(
        "ank-card group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-t-border bg-t-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary",
        // Posted in the last 48 hours: a glowing, pulsing border.
        fresh && "ank-new-card",
      )}
    >
      <div
        className={cn(
          "relative shrink-0 overflow-hidden bg-t-primary/5",
          compact ? "aspect-video sm:aspect-[8/5]" : "aspect-[5/3]",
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
        {fresh && <NewRibbon />}
        <div
          className={cn(
            "absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-1.5",
            compact && "inset-x-2 top-2",
            fresh && "justify-end",
          )}
        >
          <span
            className={cn(
              "rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-bold text-t-primary shadow-sm backdrop-blur",
              compact && "px-2 py-1",
            )}
          >
            {t(post.intent === "buy" ? "card.buyRequest" : "card.sellOffer")}
          </span>
          <span
            className={cn(
              "rounded-lg bg-slate-950/60 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur",
              compact && "px-2 py-1",
            )}
          >
            {t(`status.${post.status}`)}
          </span>
        </div>
        {isSampleRecordId(post.id) && (
          <span className="absolute bottom-3 right-3 rounded-md bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-950 shadow-sm">
            {t("card.sample")}
          </span>
        )}
        {compact && post.grade && (
          <span className="absolute bottom-3 left-3 rounded-md bg-white/95 px-2 py-1 text-xs font-semibold text-t-ink shadow-sm">
            {gradeDisplay(post.grade)}
          </span>
        )}
      </div>
      <div className={cn("flex flex-1 flex-col", compact ? "p-3.5" : "p-4 sm:p-5")}>
        <div
          className={cn("flex items-start justify-between", compact ? "flex-wrap gap-2" : "gap-3")}
        >
          <h3
            className={cn(
              "min-w-0 break-words font-display font-semibold leading-snug",
              compact ? "line-clamp-2 min-h-10 text-base leading-5" : "text-xl",
            )}
          >
            {post.productName}
          </h3>
          {!compact && post.grade && (
            <span className="shrink-0 rounded-lg bg-t-primary/10 px-2 py-1 text-xs font-bold text-t-primary">
              {gradeDisplay(post.grade)}
            </span>
          )}
        </div>
        <p
          className={cn(
            "mt-2 flex items-start gap-1.5 text-t-muted",
            compact ? "min-h-8 text-xs leading-4" : "text-sm",
          )}
        >
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 break-words">
            {post.region ? regionLabel(post.region) : t("card.ethiopia")}
            {post.process ? ` · ${processLabel(post.process)}` : ""}
          </span>
        </p>
        {detailed && post.description && (
          <p
            className={cn(
              "text-sm leading-relaxed text-t-muted",
              compact ? "mt-2 line-clamp-2 min-h-10 leading-5" : "mt-3",
            )}
          >
            {post.description}
          </p>
        )}
        <dl className={cn("grid gap-2 text-sm", compact ? "my-4 grid-cols-1" : "my-4 grid-cols-2")}>
          <div
            className={cn(
              "min-w-0",
              compact ? "border-b border-t-border pb-3" : "rounded-xl bg-t-bg p-3",
            )}
          >
            <dt className="text-xs text-t-muted">
              {t(post.intent === "buy" ? "card.targetPrice" : "card.price")}
            </dt>
            <dd
              className={cn(
                "mt-1 break-words font-bold text-t-ink",
                compact && "text-lg leading-6 tracking-tight",
              )}
            >
              {price}
            </dd>
          </div>
          <div
            className={cn(
              "min-w-0",
              compact ? "flex items-baseline justify-between gap-2" : "rounded-xl bg-t-bg p-3",
            )}
          >
            <dt className="text-xs text-t-muted">
              {t(post.intent === "buy" ? "card.requested" : "card.quantity")}
            </dt>
            <dd
              className={cn(
                "break-words font-semibold text-t-ink",
                compact ? "min-w-0 text-right" : "mt-1",
              )}
            >
              {quantity}
            </dd>
          </div>
          {detailed && !compact && post.availableFrom && (
            <div className="px-1 pt-1">
              <dt className="text-xs text-t-muted">{t("card.availableFrom")}</dt>
              <dd className="mt-1 text-xs font-medium">
                {formatAvailableDate(post.availableFrom)}
              </dd>
            </div>
          )}
          {detailed && !compact && post.packaging && (
            <div className="px-1 pt-1">
              <dt className="text-xs text-t-muted">{t("card.packaging")}</dt>
              <dd className="mt-1 text-xs font-medium">{post.packaging}</dd>
            </div>
          )}
        </dl>
        <div
          className={cn(
            "mt-auto flex text-xs text-t-muted",
            compact ? "flex-col items-start gap-1.5" : "flex-wrap items-center gap-x-2 gap-y-1",
          )}
        >
          <span className="inline-flex min-w-0 max-w-full items-center gap-1 font-semibold text-t-ink">
            <span className="truncate">{post.displayName}</span>
            {post.verifiedSupplier && (
              <>
                <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-t-success" aria-hidden />
                <span className="sr-only">{t("card.verifiedProfile")}</span>
              </>
            )}
          </span>
          {!compact && <span aria-hidden>·</span>}
          <time dateTime={post.postedAt}>
            {dateFormat({ day: "numeric", month: "short" }).format(
              new Date(post.postedAt),
            )}
          </time>
        </div>
        {detailed && !compact && post.responseTime && (
          <p className="mt-2 text-xs text-t-muted">
            {t("card.replies", { time: post.responseTime })}
          </p>
        )}
        <span
          className={cn(
            "flex min-h-10 items-center justify-between border-t border-t-border text-sm font-bold text-t-primary",
            compact ? "mt-3 pt-2" : "mt-4 pt-3",
          )}
        >
          {t(post.intent === "buy" ? "card.viewRequest" : "card.viewOffer")}
          <ArrowUpRight className="h-4 w-4" aria-hidden />
        </span>
      </div>
    </Link>
  );
}
