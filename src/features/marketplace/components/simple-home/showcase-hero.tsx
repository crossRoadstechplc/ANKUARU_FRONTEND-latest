import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, Mail } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { heroSlides } from "@/features/marketplace/data/hero-slides";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/** The hero moves on to the next slide every 8 seconds, long enough to read it. */
const SLIDE_MS = 8000;
const heroClassName =
  "relative isolate -mt-[69px] grid min-h-[clamp(400px,66svh,520px)] sm:min-h-[max(520px,min(78vh,650px))] lg:min-h-[max(560px,min(82vh,700px))] overflow-hidden bg-t-deep text-white";

type Slide = {
  id: string;
  headline: string;
  /** The words of the headline shown in the accent colour. */
  highlight?: string | undefined;
  /** Amharic headline and period, shown above the English ones on bilingual bulletins. */
  headlineAm?: string | undefined;
  periodAm?: string | undefined;
  text: string;
  primary: {
    label: string;
    to: "/explore/offers" | "/post" | "/news";
    search?: object | undefined;
  };
  secondary?: { label: string; to: "/explore/offers" | "/post"; search?: object | undefined };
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

const BG_INTERVAL_MS = 6000;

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

/** Full-bleed hero under the transparent header: cross-fading slides introducing ANKUARU. */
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
  // Moves on by itself (swipe or arrow keys change slides); reduced motion keeps it still.
  // A resting mouse does not pause it: the hero fills most of the screen, so the
  // cursor is usually over it and the text would never change. Swiping and
  // keyboard focus inside it still hold the slide.
  const running = !reduced && count > 1 && !interacting && !focused;

  const go = useCallback((i: number) => setCurrent(((i % count) + count) % count), [count]);
  const goBg = useCallback(
    (i: number) => setBgCurrent(((i % bgCount) + bgCount) % bgCount),
    [bgCount],
  );

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => go(current + 1), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [running, current, go]);

  // Background photos change every 6s, each fading into the next.
  useEffect(() => {
    if (reduced) return;
    const timer = window.setTimeout(() => goBg(bgCurrent + 1), BG_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [reduced, bgCurrent, goBg]);
  // Only the photo on show, the one fading out and the next one are in the page,
  // so the rest are not all downloaded at once.
  const bgPrevious = (bgCurrent - 1 + bgCount) % bgCount;
  const bgNext = (bgCurrent + 1) % bgCount;
  const bgMounted = [...new Set([bgPrevious, bgCurrent, bgNext])];

  return (
    <>
      <section
        ref={heroRef}
        aria-roledescription="carousel"
        aria-label="Highlights"
        className={cn(heroClassName, count > 1 && "touch-pan-y touch-pinch-zoom select-none")}
        tabIndex={count > 1 ? 0 : undefined}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget || count < 2) return;
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          go(current + (e.key === "ArrowRight" ? 1 : -1));
        }}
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
        {/* The background photos, once behind every slide, crossfading. */}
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

        {slides.map((slide, index) => {
          const active = index === current;
          // Some stories carry the same text as both headlines: show it once, in the smaller line.
          const repeated =
            Boolean(slide.headlineAm) && slide.headlineAm?.trim() === slide.headline.trim();
          const SmallLine = repeated ? (index === 0 ? "h1" : "h2") : "p";
          return (
            <div
              key={slide.id}
              aria-hidden={!active}
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${count}`}
              className={cn(
                // Stacked in one grid cell (not absolutely placed), so the tallest slide sets the height.
                "relative transition-opacity duration-[1500ms] ease-in-out [grid-area:1/1]",
                active ? "z-10 opacity-100" : "pointer-events-none opacity-0",
              )}
            >
              <div className="absolute inset-0 ank-photo-scrim" />
              <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-t-deep/70 to-transparent" />
              {/* Phones: the text spans the width, so darken the whole lower half beneath it. */}
              <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-t-deep via-t-deep/85 to-transparent sm:hidden" />

              <div className="page-container relative flex h-full flex-col justify-center pb-16 pt-[88px] sm:pt-24">
                <div className="max-w-2xl md:max-w-[56%] lg:max-w-[60%]">
                  {slide.headlineAm && (
                    <div className={cn(reveal(active, reduced), "delay-150")}>
                      <SmallLine
                        lang="am"
                        className={cn(
                          "mt-4 font-bold",
                          // Alone, it is the slide's headline and needs a headline's size.
                          repeated
                            ? "line-clamp-3 text-balance text-[clamp(22px,6.2vw,26px)] leading-tight sm:text-4xl lg:text-[2.75rem]"
                            : "text-[clamp(15px,4.4vw,17px)] leading-snug sm:text-xl lg:text-2xl",
                        )}
                      >
                        {slide.headlineAm}
                      </SmallLine>
                      {slide.periodAm && (
                        <p lang="am" className="mt-1 text-xs font-medium text-white/80 sm:text-sm">
                          {slide.periodAm}
                        </p>
                      )}
                    </div>
                  )}
                  {repeated ? null : index === 0 ? (
                    <h1
                      className={cn(
                        headline,
                        slide.headlineAm ? headlineSmall : headlineLarge,
                        reveal(active, reduced),
                        "delay-200",
                      )}
                    >
                      <Highlighted text={slide.headline} highlight={slide.highlight} />
                    </h1>
                  ) : (
                    <h2
                      className={cn(
                        headline,
                        slide.headlineAm ? headlineSmall : headlineLarge,
                        reveal(active, reduced),
                        "delay-200",
                      )}
                    >
                      <Highlighted text={slide.headline} highlight={slide.highlight} />
                    </h2>
                  )}
                  <p
                    className={cn(
                      "mt-2.5 line-clamp-3 max-w-xl text-sm leading-relaxed text-white/90 min-[400px]:text-[15px] sm:mt-4 sm:text-lg",
                      reveal(active, reduced),
                      "delay-300",
                    )}
                  >
                    {slide.text}
                  </p>
                  {/* Same two calls to action on every slide; only the visible slide's are focusable. */}
                  <div
                    className={cn(
                      "mt-5 flex flex-wrap items-center gap-3 sm:mt-7",
                      reveal(active, reduced),
                      "delay-500",
                    )}
                  >
                    <Link
                      to="/about"
                      tabIndex={active ? undefined : -1}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-t-money px-5 text-sm font-semibold text-t-deep shadow-lg transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-12 sm:px-6 sm:text-base"
                    >
                      {t("hero.aboutUs")}
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                    <Link
                      to="/about"
                      hash="contact"
                      tabIndex={active ? undefined : -1}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/60 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-12 sm:px-6 sm:text-base"
                    >
                      <Mail className="h-4 w-4" aria-hidden />
                      {t("hero.contactUs")}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Quiet while the slides move by themselves; speaks up for changes the visitor makes. */}
        <p className="sr-only" aria-live={running ? "off" : "polite"}>
          Slide {current + 1} of {count}: {slides[current]?.headline}
        </p>
        {/* Scroll on: sits on the hero's bottom edge, just above the exchange rates. */}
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
    </>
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
  "mt-3 line-clamp-3 max-w-2xl text-balance sm:mt-4 font-display font-extrabold leading-[1.08] tracking-tight [text-shadow:0_2px_18px_rgba(0,0,0,0.35)]";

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
const headlineLarge = "text-[clamp(26px,8vw,34px)] sm:text-[2.6rem] lg:text-[3.4rem]";
// A bilingual bulletin already has the Amharic headline above, so the English one steps down.
const headlineSmall = "text-[clamp(19px,5.6vw,23px)] sm:text-3xl lg:text-[2.6rem]";
