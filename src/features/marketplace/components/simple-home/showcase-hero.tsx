import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { fetchListingOptions } from "@/features/marketplace/api/marketplace.api";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import { heroSlides } from "@/features/marketplace/data/hero-slides";
import type { CategoryId, PostIntent } from "@/features/marketplace/types/commodity";
import { queryKeys } from "@/shared/api/query-keys";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/** The hero moves on to the next slide every 8 seconds, long enough to read it. */
const SLIDE_MS = 8000;
const heroClassName =
  "relative isolate -mt-[69px] grid min-h-[clamp(400px,66svh,520px)] sm:min-h-[max(520px,min(78vh,650px))] lg:min-h-[max(560px,min(82vh,700px))] overflow-hidden bg-t-deep text-white";

type Cta = {
  label: string;
  to: "/explore/offers" | "/post";
  search?: { intent?: PostIntent | "all"; category?: CategoryId | "all" } | undefined;
};

type Slide = {
  id: string;
  headline: string;
  /** The words of the headline shown in the accent colour. */
  highlight?: string | undefined;
  text: string;
  primary: Cta;
  secondary?: Cta | undefined;
};

/**
 * Photos behind the hero, crossfading one into the next. (Two very small photos,
 * 236×354 and 420×746, were left out: they turned to blur at full hero width.)
 */
const HERO_BG_IMAGES = [
  "/hero/photo_1_2026-11-25_11-40-52.jpg",
  "/hero/photo_2_2026-11-25_11-40-52.jpg",
  "/hero/photo_3_2026-11-25_11-40-52.jpg",
  "/hero/photo_4_2026-11-25_11-40-52.jpg",
  "/hero/photo_5_2024-12-03_12-48-29.jpg",
  "/hero/photo_6_2026-11-25_11-40-52.jpg",
  "/hero/photo_8_2026-11-25_11-40-52.jpg",
  "/hero/photo_9_2026-11-25_11-40-52.jpg",
  "/hero/photo_10_2026-11-25_11-40-52.jpg",
  "/hero/photo_11_2026-11-25_11-40-52.jpg",
  "/hero/photo_12_2026-11-25_11-40-52.jpg",
  "/hero/photo_12_2024-12-03_11-56-54.jpg",
  "/hero/photo_13_2026-11-25_11-40-52.jpg",
  "/hero/photo_14_2026-11-25_11-40-52.jpg",
  "/hero/photo_15_2026-11-25_11-40-52.jpg",
  "/hero/photo_16_2026-11-25_11-40-52.jpg",
  "/hero/photo_17_2026-11-25_11-40-52.jpg",
  "/hero/photo_18_2026-11-25_11-40-52.jpg",
];

/** Suggested when the live counts have not loaded yet. */
const FALLBACK_CATEGORIES: CategoryId[] = ["coffee", "pulses-legumes", "oil-seeds", "spices-herbs"];

/** The hero introduces ANKUARU; news has its own section and page. */
const slides: Slide[] = heroSlides.map((s) => ({
  id: s.id,
  headline: s.headline,
  highlight: s.highlight,
  text: s.subheadline,
  primary: { label: s.primaryCta.label, to: s.primaryCta.to, search: s.primaryCta.search },
  ...(s.secondaryCta && {
    secondary: {
      label: s.secondaryCta.label,
      to: s.secondaryCta.to,
      search: s.secondaryCta.search,
    },
  }),
}));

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

/** Live counts and the busiest categories, from the public listing tallies. */
function useMarketPulse() {
  const { data } = useQuery({
    queryKey: queryKeys.listings.options,
    queryFn: fetchListingOptions,
    staleTime: 5 * 60_000,
  });
  return useMemo(() => {
    if (!data) return { stats: null, categories: FALLBACK_CATEGORIES };
    const counts = Object.entries(data.categories).filter(([, count]) => count > 0);
    const listings = counts.reduce((sum, [, count]) => sum + count, 0);
    const distinct = (rows: { category: string; name: string; count: number }[]) =>
      new Set(rows.filter((row) => row.count > 0).map((row) => row.name.toLowerCase())).size;
    const known = new Set(CATEGORIES.map((category) => category.id as string));
    const busiest = counts
      .filter(([id]) => known.has(id))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([id]) => id as CategoryId);
    return {
      stats:
        listings > 0
          ? [
              { value: listings, label: listings === 1 ? "live listing" : "live listings" },
              { value: distinct(data.products), label: "products" },
              { value: distinct(data.regions), label: "regions" },
            ]
          : null,
      categories: busiest.length > 0 ? busiest : FALLBACK_CATEGORIES,
    };
  }, [data]);
}

/**
 * Full-bleed hero under the transparent header. The slide text rotates; the
 * market search, category shortcuts and live counts below it stay put.
 */
export function ShowcaseHero() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const count = slides.length;
  const bgCount = HERO_BG_IMAGES.length;
  const reduced = useReducedMotion();
  const pulse = useMarketPulse();
  const [current, setCurrent] = useState(0);
  const [bgCurrent, setBgCurrent] = useState(0);
  const [query, setQuery] = useState("");
  const [interacting, setInteracting] = useState(false);
  /** Keyboard focus inside the hero: hold the slide so it can be read. */
  const [focused, setFocused] = useState(false);
  const gesture = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const dragged = useRef(false);
  const heroRef = useRef<HTMLElement>(null);

  /** Scrolls past the hero to the search and the market. */
  const scrollToNext = () => {
    const hero = heroRef.current;
    if (!hero) return;
    // Land just below the sticky site header (61px).
    const top = hero.getBoundingClientRect().bottom + window.scrollY - 61;
    window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
  };
  // Moves on by itself (swipe, arrow keys and the dots change slides); reduced motion keeps it still.
  // A resting mouse does not pause it: the hero fills most of the screen, so the
  // cursor is usually over it and the text would never change. Swiping and
  // keyboard focus inside it still hold the slide.
  const running = !reduced && count > 1 && !interacting && !focused;

  // The photo moves on with the slide, so text and picture change together.
  const go = useCallback(
    (i: number) => {
      setCurrent(((i % count) + count) % count);
      setBgCurrent((bg) => (bg + 1) % bgCount);
    },
    [count, bgCount],
  );

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => go(current + 1), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [running, current, go]);

  // Only the photo on show, the one fading out and the next one are in the page,
  // so the rest are not all downloaded at once.
  const bgPrevious = (bgCurrent - 1 + bgCount) % bgCount;
  const bgNext = (bgCurrent + 1) % bgCount;
  const bgMounted = [...new Set([bgPrevious, bgCurrent, bgNext])];

  const search = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    void navigate({ to: "/explore/offers", search: q ? { q } : {} });
  };

  return (
    <section
      ref={heroRef}
      aria-roledescription="carousel"
      aria-label="Highlights"
      className={cn(heroClassName, count > 1 && "touch-pan-y touch-pinch-zoom")}
      onPointerDown={(e) => {
        if (e.button !== 0 || !e.isPrimary || count < 2) return;
        // Typing or selecting in the search must not start a swipe.
        if ((e.target as HTMLElement).closest("form")) return;
        dragged.current = false;
        gesture.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
        setInteracting(true);
      }}
      onPointerMove={(e) => {
        const start = gesture.current;
        if (!start || e.pointerId !== start.pointerId) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
        dragged.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerUp={(e) => {
        const start = gesture.current;
        if (!start || e.pointerId !== start.pointerId) return;
        gesture.current = null;
        setInteracting(false);
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
        dragged.current = true;
        go(current + (dx < 0 ? 1 : -1));
      }}
      onPointerCancel={() => {
        gesture.current = null;
        dragged.current = false;
        setInteracting(false);
      }}
      onPointerLeave={() => {
        if (dragged.current) return;
        gesture.current = null;
        setInteracting(false);
      }}
      onClickCapture={(e) => {
        if (!dragged.current) return;
        e.preventDefault();
        e.stopPropagation();
        dragged.current = false;
      }}
      onDragStart={(e) => {
        if (!(e.target as HTMLElement).closest("form")) e.preventDefault();
      }}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      {/* The background photos, crossfading as the slides change. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {bgMounted.map((index) => (
          <img
            key={HERO_BG_IMAGES[index]}
            src={HERO_BG_IMAGES[index]}
            alt=""
            loading="eager"
            fetchPriority={index === 0 ? "high" : "low"}
            decoding="async"
            draggable={false}
            className={cn(
              // Phones: every photo covers the whole hero. Wider screens: every photo
              // covers the same right-hand panel (60% wide, full height), so the
              // portrait photos are barely enlarged instead of ~1.8×; its left edge
              // blends into the green behind the headline.
              "absolute inset-0 h-full w-full object-cover object-[center_40%] transition-opacity duration-[1400ms] ease-in-out",
              "md:left-auto md:w-[60%] md:[mask-image:linear-gradient(to_right,transparent,black_25%)]",
              index === bgCurrent ? "opacity-100" : "opacity-0",
            )}
          />
        ))}
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute inset-0 ank-photo-scrim" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-t-deep/70 to-transparent" />
        {/* Phones: the text spans the width, so darken the whole lower part beneath it. */}
        <div className="absolute inset-x-0 bottom-0 h-[85%] bg-gradient-to-t from-t-deep via-t-deep/85 to-transparent sm:hidden" />
      </div>

      <div className="page-container relative z-10 flex flex-col justify-center pb-16 pt-[88px] sm:pt-24">
        <div className="max-w-2xl md:max-w-[56%] lg:max-w-[60%]">
          {/* The slides, stacked in one grid cell so the tallest sets the height. */}
          <div
            className="grid select-none"
            tabIndex={count > 1 ? 0 : undefined}
            onKeyDown={(e) => {
              if (count < 2 || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
              e.preventDefault();
              go(current + (e.key === "ArrowRight" ? 1 : -1));
            }}
          >
            {slides.map((slide, index) => {
              const active = index === current;
              const Heading = index === 0 ? "h1" : "h2";
              return (
                <div
                  key={slide.id}
                  aria-hidden={!active}
                  aria-roledescription="slide"
                  aria-label={`${index + 1} of ${count}`}
                  className={cn(
                    "transition-opacity duration-[1500ms] ease-in-out [grid-area:1/1]",
                    active ? "z-10 opacity-100" : "pointer-events-none opacity-0",
                  )}
                >
                  <Heading className={cn(headline, reveal(active, reduced), "delay-200")}>
                    <Highlighted text={slide.headline} highlight={slide.highlight} />
                  </Heading>
                  <p
                    className={cn(
                      "mt-2.5 line-clamp-2 max-w-xl text-sm leading-relaxed text-white/90 min-[400px]:text-[15px] sm:mt-4 sm:text-lg",
                      reveal(active, reduced),
                      "delay-300",
                    )}
                  >
                    {slide.text}
                  </p>
                  <div
                    className={cn(
                      "mt-5 flex flex-wrap items-center gap-3 sm:mt-6",
                      reveal(active, reduced),
                      "delay-500",
                    )}
                  >
                    <Link
                      to={slide.primary.to}
                      search={slide.primary.search ?? {}}
                      tabIndex={active ? undefined : -1}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-t-money px-5 text-sm font-semibold text-t-deep shadow-lg transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-12 sm:px-6 sm:text-base"
                    >
                      {slide.primary.label}
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                    {slide.secondary && (
                      <Link
                        to={slide.secondary.to}
                        search={slide.secondary.search ?? {}}
                        tabIndex={active ? undefined : -1}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/60 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-12 sm:px-6 sm:text-base"
                      >
                        {slide.secondary.label}
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Straight into the market: search, the busiest categories, live counts. */}
          <form
            role="search"
            onSubmit={search}
            className="mt-6 flex max-w-xl items-center gap-2 rounded-full bg-white p-1.5 pl-4 shadow-xl sm:mt-8"
          >
            <Search className="h-4 w-4 shrink-0 text-t-muted" aria-hidden />
            <label htmlFor="hero-search" className="sr-only">
              Search the market
            </label>
            <input
              id="hero-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search coffee, sesame, pulses…"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm text-t-ink outline-none placeholder:text-t-muted sm:text-base"
            />
            <button
              type="submit"
              className="inline-flex min-h-10 shrink-0 items-center rounded-full bg-t-primary px-4 text-sm font-semibold text-white transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary sm:px-5"
            >
              Search
            </button>
          </form>
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="Popular categories">
            {pulse.categories.map((id) => (
              <li key={id}>
                <Link
                  to="/explore/offers"
                  search={{ category: id }}
                  className="inline-flex min-h-8 items-center rounded-full border border-white/30 bg-white/10 px-3 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-white/20 sm:text-sm"
                >
                  {CATEGORIES.find((category) => category.id === id)?.name ?? id}
                </Link>
              </li>
            ))}
          </ul>
          {pulse.stats && (
            <dl className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-white/85">
              {pulse.stats.map((stat) => (
                <div key={stat.label} className="flex items-baseline gap-1.5">
                  <dt className="sr-only">{stat.label}</dt>
                  <dd className="font-display text-lg font-bold tabular-nums text-white">
                    <CountUp value={stat.value} still={reduced} />
                  </dd>
                  <span aria-hidden>{stat.label}</span>
                </div>
              ))}
            </dl>
          )}

          {count > 1 && (
            <div className="mt-6 flex items-center gap-2" role="group" aria-label="Choose a slide">
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => go(index)}
                  aria-label={`Slide ${index + 1}: ${slide.headline}`}
                  aria-current={index === current ? "true" : undefined}
                  className="grid h-6 place-items-center"
                >
                  <span
                    className={cn(
                      "block h-1.5 rounded-full transition-all duration-300",
                      index === current ? "w-7 bg-t-money" : "w-1.5 bg-white/50 hover:bg-white/80",
                    )}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quiet while the slides move by themselves; speaks up for changes the visitor makes. */}
      <p className="sr-only" aria-live={running ? "off" : "polite"}>
        Slide {current + 1} of {count}: {slides[current]?.headline}
      </p>
      {/* Scroll on: sits on the hero's bottom edge, just above the next section. */}
      <div className="absolute inset-x-0 bottom-1 z-20 flex justify-center sm:bottom-3">
        <button
          type="button"
          onClick={scrollToNext}
          aria-label={t("hero.exploreMoreLabel")}
          className="grid h-12 w-12 cursor-pointer place-items-center border-0 bg-transparent text-white transition-opacity duration-200 hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none"
        >
          <ChevronDown
            className="h-9 w-9 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] motion-safe:animate-bounce"
            aria-hidden
          />
        </button>
      </div>
    </section>
  );
}

/** Counts from 0 up to `value` with an ease-out, once the number arrives. */
function CountUp({ value, still }: { value: number; still: boolean }) {
  const [shown, setShown] = useState(still ? value : 0);
  useEffect(() => {
    if (still) {
      setShown(value);
      return;
    }
    let frame = 0;
    const started = performance.now();
    const duration = 1400;
    const tick = (now: number) => {
      const progress = Math.min((now - started) / duration, 1);
      // Fast at first, settling gently on the final figure.
      setShown(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, still]);
  return <>{shown.toLocaleString()}</>;
}

const reveal = (active: boolean, reduced: boolean) =>
  reduced
    ? ""
    : cn(
        "transition-all duration-700 ease-out",
        active ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
      );

const headline =
  "line-clamp-3 max-w-2xl text-balance font-display font-extrabold leading-[1.08] tracking-tight [text-shadow:0_2px_18px_rgba(0,0,0,0.35)] text-[clamp(26px,8vw,34px)] sm:text-[2.6rem] lg:text-[3.4rem]";

/** The headline with its key words in the accent colour. */
function Highlighted({ text, highlight }: { text: string; highlight?: string | undefined }) {
  const at = highlight ? text.indexOf(highlight) : -1;
  if (!highlight || at === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span className="text-t-money">{highlight}</span>
      {text.slice(at + highlight.length)}
    </>
  );
}
