import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { heroSlides } from "@/features/marketplace/data/hero-slides";
import { openPostListing } from "@/features/marketplace/stores/post-listing-modal-store";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";
import type { MessageKey } from "@/shared/i18n/use-language";

/** The hero moves on to the next slide every 8 seconds, long enough to read it. */
const SLIDE_MS = 8000;
// The hero is 80% of the screen's height and the Buy/Sell strip under it the
// other 20%. Phones keep a 560px floor so the text fits; from tablet width up
// it is exactly 80%, and on short laptop screens (760px tall or less) the
// spacing and headline shrink so the text still fits inside it.
const heroClassName =
  "relative isolate -mt-[69px] grid min-h-[max(80dvh,560px)] overflow-hidden md:min-h-[80dvh] bg-t-deep text-white";

type Slide = {
  id: string;
  headline: MessageKey;
  /** The words of the headline shown in the accent colour (part of the translated headline). */
  highlight: MessageKey;
  text: MessageKey;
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

/** The hero introduces ANKUARU; news has its own section and page. */
const slides: Slide[] = heroSlides.map((s) => ({
  id: s.id,
  headline: `hero.slide.${s.id}.headline` as MessageKey,
  highlight: `hero.slide.${s.id}.highlight` as MessageKey,
  text: `hero.slide.${s.id}.text` as MessageKey,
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

/** Full-bleed hero under the transparent header with rotating text and photos. */
export function ShowcaseHero() {
  const { t } = useLanguage();
  const count = slides.length;
  const bgCount = HERO_BG_IMAGES.length;
  const reduced = useReducedMotion();
  const [current, setCurrent] = useState(0);
  const [bgCurrent, setBgCurrent] = useState(0);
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
  // Moves on by itself (swipe and arrow keys change slides); reduced motion keeps it still.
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

  return (
    <section
      ref={heroRef}
      aria-roledescription="carousel"
      aria-label={t("hero.highlights")}
      className={cn(heroClassName, count > 1 && "touch-pan-y touch-pinch-zoom")}
      onPointerDown={(e) => {
        if (e.button !== 0 || !e.isPrimary || count < 2) return;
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
      onDragStart={(e) => e.preventDefault()}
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
        <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-t-deep/70 to-transparent" />
        {/* Phones: the text spans the width, so darken the whole lower part beneath it. */}
        <div className="absolute inset-0 bg-gradient-to-b from-t-deep/45 via-t-deep/80 to-t-deep/90 sm:hidden" />
        {/* Wider screens: keep the text side solid green and fade into the photo only past the text. */}
        <div className="absolute inset-y-0 left-0 hidden w-[62%] bg-gradient-to-r from-t-deep/70 via-t-deep/45 to-transparent sm:block" />
      </div>

      <div className="page-container relative z-10 flex flex-col justify-center pb-20 pt-[101px] sm:pb-24 sm:pt-[117px] md:[@media(max-height:760px)]:pb-16 md:[@media(max-height:760px)]:pt-[89px]">
        <div className="max-w-2xl md:max-w-[52%] lg:max-w-[50%] 2xl:max-w-[46rem]">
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
                  aria-label={t("hero.slideN", { n: index + 1, count })}
                  className={cn(
                    "transition-opacity duration-[1500ms] ease-in-out [grid-area:1/1]",
                    active ? "z-10 opacity-100" : "pointer-events-none opacity-0",
                  )}
                >
                  <Heading className={cn(headline, reveal(active, reduced), "delay-200")}>
                    <Highlighted text={t(slide.headline)} highlight={t(slide.highlight)} />
                  </Heading>
                  <p
                    className={cn(
                      "mt-3 line-clamp-3 max-w-xl text-base leading-[1.6] text-white/95 [text-shadow:0_1px_10px_rgba(0,0,0,0.45)] sm:mt-3.5 sm:text-[17px] sm:leading-[1.6] lg:mt-4 lg:max-w-2xl lg:text-[clamp(1.0625rem,min(1.3vw,2.4dvh),1.25rem)] md:[@media(max-height:760px)]:line-clamp-2 md:[@media(max-height:760px)]:text-base",
                      reveal(active, reduced),
                      "delay-300",
                    )}
                  >
                    {t(slide.text)}
                  </p>
                  <div
                    className={cn(
                      "mt-6 grid grid-cols-2 gap-3 sm:mt-6 sm:flex sm:flex-wrap sm:items-center lg:mt-7 lg:gap-4 md:[@media(max-height:760px)]:mt-5",
                      reveal(active, reduced),
                      "delay-500",
                    )}
                  >
                    <Link
                      to="/explore/offers"
                      tabIndex={active ? undefined : -1}
                      className="inline-flex min-h-12 items-center capitalize justify-center gap-2 rounded-full text-center border border-white/60 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-12 sm:px-6 sm:text-base lg:min-h-12 lg:px-7 lg:text-base"
                    >
                      {t("nav.market")}
                    </Link>
                    <button
                      type="button"
                      onClick={() => openPostListing()}
                      tabIndex={active ? undefined : -1}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full text-center bg-t-money px-5 text-sm font-semibold text-t-deep shadow-lg transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-12 sm:px-6 sm:text-base lg:min-h-12 lg:px-7 lg:text-base"
                    >
                      {t("nav.post")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quiet while the slides move by themselves; speaks up for changes the visitor makes. */}
      <p className="sr-only" aria-live={running ? "off" : "polite"}>
        {t("hero.slideOf", {
          n: current + 1,
          count,
          headline: t(slides[current]?.headline ?? "hero.slide.welcome.headline"),
        })}
      </p>
      {/* Scroll on: sits on the hero's bottom edge, just above the next section. */}
      <div className="absolute inset-x-0 bottom-2 z-20 flex justify-center sm:bottom-5">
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

const reveal = (active: boolean, reduced: boolean) =>
  reduced
    ? ""
    : cn(
        "transition-all duration-700 ease-out",
        active ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
      );

const headline =
  "line-clamp-3 max-w-2xl text-balance font-display font-extrabold capitalize leading-[1.14] tracking-[-0.02em] sm:leading-[1.1] [text-shadow:0_2px_20px_rgba(0,0,0,0.5)] text-[clamp(30px,8vw,38px)] sm:text-[clamp(2.5rem,5.6vw,3rem)] lg:text-[clamp(2.8rem,min(3.9vw,7dvh),4rem)] md:[@media(max-height:760px)]:text-[clamp(2rem,6dvh,2.75rem)]";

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
