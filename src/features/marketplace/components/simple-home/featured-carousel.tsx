import { Link } from "@tanstack/react-router";
import { BadgeCheck, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { PriceLock } from "@/features/marketplace/components/simple-home/price-lock";
import { maskPrice, useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import {
  formatPrice,
  formatQuantity,
  regionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import type { MarketPost, OfferSearch } from "@/features/marketplace/types/commodity";
import { cn } from "@/shared/lib/utils";
import { CategoryGlyph } from "@/features/marketplace/components/category-icon";
import { CATEGORY_PHOTO } from "@/features/marketplace/lib/category-emoji";
import { useLanguage } from "@/shared/i18n/use-language";

const MAX_FEATURED = 6;
const SLIDE_MS = 6000;

/**
 * Featured = open listings: those with their own photo first, then verified
 * traders, then the newest. Listings without a photo still qualify and show
 * their commodity's example photo (labelled) or icon. Follows the Buy/Sell
 * choice so it never shows the wrong side.
 */
function pickFeatured(posts: MarketPost[], intent: NonNullable<OfferSearch["intent"]>) {
  return posts
    .filter(
      (p) =>
        (p.status === "Active" || p.status === "Closing Soon") &&
        (intent === "all" || p.intent === intent),
    )
    .sort(
      (a, b) =>
        Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl)) ||
        Number(Boolean(b.verifiedSupplier)) - Number(Boolean(a.verifiedSupplier)) ||
        b.postedAt.localeCompare(a.postedAt),
    )
    .slice(0, MAX_FEATURED);
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** One featured product at a time, as a large cross-fading banner. */
export function FeaturedCarousel({
  posts,
  intent,
  showPrices,
  pending,
}: {
  posts: MarketPost[];
  intent: NonNullable<OfferSearch["intent"]>;
  showPrices: boolean;
  pending: boolean;
}) {
  const featured = useMemo(() => pickFeatured(posts, intent), [posts, intent]);
  const count = featured.length;
  const reduced = useReducedMotion();
  const [current, setCurrent] = useState(0);
  const [hovered, setHovered] = useState(false);
  const touchX = useRef<number | null>(null);
  const running = !reduced && !hovered && count > 1;

  const go = useCallback((i: number) => setCurrent(((i % count) + count) % count), [count]);

  useEffect(() => setCurrent(0), [intent]);
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => go(current + 1), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [running, current, go]);

  if (pending) {
    return <div className="h-[260px] animate-pulse rounded-3xl bg-t-soft md:h-[280px]" />;
  }

  if (count === 0) {
    return (
      <div className="rounded-3xl bg-t-deep px-6 py-8 text-white md:px-10">
        <p className="text-sm font-semibold text-white/75">ANKUARU marketplace</p>
        <p className="mt-1 font-display text-2xl font-bold md:text-3xl">Explore the market</p>
        <p className="mt-3 max-w-lg text-white/80">
          Coffee, sesame, pulses, spices and grains from traders across Ethiopia.
        </p>
      </div>
    );
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured products"
      className="relative h-[260px] overflow-hidden rounded-3xl bg-t-deep text-white shadow-[var(--ank-elev)] md:h-[280px]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const start = touchX.current;
        const end = e.changedTouches[0]?.clientX;
        touchX.current = null;
        if (start == null || end == null || Math.abs(end - start) < 40) return;
        go(current + (end < start ? 1 : -1));
      }}
    >
      {featured.map((post, index) => (
        <FeaturedSlide
          key={post.id}
          post={post}
          active={index === current}
          reduced={reduced}
          showPrices={showPrices}
          label={`${index + 1} of ${count}`}
        />
      ))}

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous featured product"
            onClick={() => go(current - 1)}
            className={cn(arrow, "left-4")}
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Next featured product"
            onClick={() => go(current + 1)}
            className={cn(arrow, "right-4")}
          >
            <ChevronRight className="h-5 w-5" aria-hidden />
          </button>
          <div className="absolute bottom-4 left-6 z-20 flex gap-2 md:left-16">
            {featured.map((post, i) => (
              <button
                key={post.id}
                type="button"
                aria-label={`Show featured product ${i + 1}`}
                aria-current={i === current ? "true" : undefined}
                onClick={() => go(i)}
                className="relative h-1.5 overflow-hidden rounded-full bg-white/35 transition-all duration-300"
                style={{ width: i === current ? 44 : 20 }}
              >
                {i === current && (
                  <span
                    key={`${current}-${running}`}
                    className="absolute inset-y-0 left-0 rounded-full bg-t-cta"
                    style={
                      running
                        ? { animation: `ank-featured-progress ${SLIDE_MS}ms linear forwards` }
                        : { width: "100%" }
                    }
                  />
                )}
              </button>
            ))}
          </div>
          <style>{`@keyframes ank-featured-progress { from { width: 0% } to { width: 100% } }`}</style>
        </>
      )}
      <p className="sr-only" aria-live="polite">
        Featured {current + 1} of {count}: {featured[current]?.productName}
      </p>
    </section>
  );
}

function FeaturedSlide({
  post,
  active,
  reduced,
  showPrices,
  label,
}: {
  post: MarketPost;
  active: boolean;
  reduced: boolean;
  showPrices: boolean;
  label: string;
}) {
  const { locked } = useShowPrices();
  const { t } = useLanguage();
  const [failed, setFailed] = useState(false);
  // The listing's own photo, else its commodity's example photo (labelled below).
  const example = post.imageUrl ? undefined : CATEGORY_PHOTO[post.categoryId];
  const photo = post.imageUrl ?? example;
  const price = maskPrice(
    formatPrice(post.priceAmount, post.priceUnit, post.priceCurrency),
    showPrices,
  );
  const quantity =
    post.quantityValue != null && post.quantityUnit
      ? `${post.quantityValue} ${post.quantityUnit}`
      : formatQuantity(post);
  const reveal = reduced
    ? ""
    : cn(
        "transition-all duration-700 ease-out",
        active ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0",
      );

  return (
    <div
      aria-hidden={!active}
      aria-roledescription="slide"
      aria-label={label}
      className={cn(
        "absolute inset-0 transition-opacity duration-1000",
        active ? "z-10 opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      {photo && !failed ? (
        <img
          src={photo}
          alt=""
          onError={() => setFailed(true)}
          className={cn(
            "absolute inset-0 h-full w-full object-cover ease-out",
            reduced ? "" : "transition-transform duration-[7000ms]",
            active && !reduced ? "scale-110" : "scale-100",
          )}
        />
      ) : (
        <div
          className="absolute inset-y-0 right-0 grid w-1/2 place-items-center text-7xl opacity-40"
          aria-hidden
        >
          <CategoryGlyph id={post.categoryId} />
        </div>
      )}
      <div className="absolute inset-0 ank-hero-scrim" />
      {example && !failed && (
        <span className="absolute right-4 top-4 z-10 rounded-md bg-black/50 px-2 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur">
          {t("card.examplePhoto")}
        </span>
      )}

      <div className="relative flex h-full max-w-xl flex-col justify-center px-6 pb-8 md:px-16">
        <h2
          className={cn(
            "line-clamp-1 font-display text-2xl font-bold leading-tight md:text-3xl",
            reveal,
            "delay-200",
          )}
        >
          {post.productName}
        </h2>
        <p
          className={cn(
            "mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/85 md:text-sm",
            reveal,
            "delay-300",
          )}
        >
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-4 w-4" aria-hidden />
            {post.region ? regionLabel(post.region) : "Ethiopia"}
          </span>
          <span className="opacity-50">·</span>
          <span className="inline-flex items-center gap-1">
            {post.displayName}
            {post.verifiedSupplier && (
              <BadgeCheck className="h-4 w-4 text-lime-300" aria-label="Verified" />
            )}
          </span>
          <span className="opacity-50">·</span>
          <span>{quantity}</span>
        </p>
        <div className={cn("mt-4 flex flex-wrap items-center gap-3", reveal, "delay-500")}>
          {locked ? (
            <PriceLock className="rounded-full bg-white/15 px-3 py-1.5 text-white backdrop-blur" />
          ) : (
            <p className="text-2xl font-bold">
              <span className="sr-only">Price: </span>
              {price}
            </p>
          )}
          <Link
            to="/explore/offers/$postId"
            params={{ postId: post.id }}
            tabIndex={active ? 0 : -1}
            className="ank-btn inline-flex items-center gap-2 rounded-full bg-t-cta px-5 py-2 text-sm font-semibold text-white shadow-lg hover:scale-105"
          >
            View details
          </Link>
        </div>
      </div>
    </div>
  );
}

const arrow =
  "absolute top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-md transition-colors hover:bg-white/30 md:grid";
