import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { heroSlides } from "@/features/marketplace/data/hero-slides";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/** The hero moves on to the next slide every 15 seconds, leaving time to read it. */
const SLIDE_MS = 15000;
const heroClassName =
  "relative isolate -mt-[61px] h-[clamp(310px,52svh,430px)] sm:h-[min(72vh,600px)] sm:min-h-[480px] lg:h-[min(76vh,660px)] lg:min-h-[530px] overflow-hidden bg-t-deep text-white";

type Slide = {
  id: string;
  headline: string;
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

/** The ANKUARU emblem shown on the right of the hero. */
const HERO_EMBLEM = "/hero/ankuaru-logo.jpg";

/** The hero introduces ANKUARU; news has its own section and page. */
const slides: Slide[] = heroSlides.map((s) => ({
  id: s.id,
  headline: s.headline,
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
  const reduced = useReducedMotion();
  const [current, setCurrent] = useState(0);
  const [interacting, setInteracting] = useState(false);
  const gesture = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const dragged = useRef(false);
  const heroRef = useRef<HTMLElement>(null);

  /** Scrolls past the hero, so the exchange rates pin under the header and the market follows. */
  const scrollToNext = () => {
    const hero = heroRef.current;
    if (!hero) return;
    // Land just below the sticky site header (61px).
    const top = hero.getBoundingClientRect().bottom + window.scrollY - 61;
    window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
  };
  // Moves on by itself (swipe to change slides); reduced motion keeps it still.
  const running = !reduced && !interacting && count > 1;

  const go = useCallback((i: number) => setCurrent(((i % count) + count) % count), [count]);

  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => go(current + 1), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [running, current, go]);

  return (
    <>
      <section
        ref={heroRef}
        aria-roledescription="carousel"
        aria-label="Highlights"
        className={cn(
          heroClassName,
          count > 1 &&
            "touch-pan-y touch-pinch-zoom select-none cursor-grab active:cursor-grabbing",
        )}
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
      >
        {/*
          The ANKUARU picture, large on the right and the same on every slide. Its edges
          dissolve into the hero's green (no frame or border), so it reads as part of the
          brand backdrop rather than a pasted-in photo.
        */}
        <div className="pointer-events-none absolute inset-0 z-[5] mx-auto flex max-w-[1600px] items-start justify-end md:items-center lg:pr-6">
          <img
            src={HERO_EMBLEM}
            alt=""
            width={640}
            height={640}
            draggable={false}
            className={cn(
              "aspect-square h-auto object-cover saturate-[1.15] contrast-[1.05]",
              // Phones: a softer picture behind the top of the hero, clear of the text below.
              "mr-4 mt-16 w-[40vw] max-w-[170px] opacity-70",
              // Tablets up: large and fully visible, beside the text.
              "md:mr-10 md:mt-8 md:w-[min(24vw,340px)] md:max-w-none md:opacity-100 lg:mr-20",
              "[mask-image:radial-gradient(ellipse_at_center,black_52%,transparent_71%)]",
              reduced ? "" : "transition-transform duration-[20000ms] ease-out",
              !reduced && "scale-[1.02]",
            )}
          />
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
                "absolute inset-0 transition-opacity duration-[1500ms] ease-in-out",
                active ? "z-10 opacity-100" : "pointer-events-none opacity-0",
              )}
            >
              <div className="absolute inset-0 ank-hero-scrim" />
              <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-t-deep/70 to-transparent" />

              <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-end px-4 pb-10 pt-[72px] min-[400px]:px-5 min-[400px]:pb-12 sm:justify-center sm:px-6 sm:pb-14 sm:pt-20">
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
                      {slide.headline}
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
                      {slide.headline}
                    </h2>
                  )}
                  <p
                    className={cn(
                      "mt-3 line-clamp-3 max-w-xl text-[15px] leading-relaxed text-white/90 sm:mt-4 sm:text-lg",
                      reveal(active, reduced),
                      "delay-300",
                    )}
                  >
                    {slide.text}
                  </p>
                  <div
                    className={cn(
                      "mt-5 flex flex-wrap gap-3 sm:mt-8",
                      reveal(active, reduced),
                      "delay-500",
                    )}
                  >
                    <Link
                      to={slide.primary.to}
                      search={slide.primary.search ?? {}}
                      tabIndex={active ? 0 : -1}
                      className={primaryButton}
                    >
                      {slide.primary.label}
                    </Link>
                    {slide.secondary && (
                      <Link
                        to={slide.secondary.to}
                        search={slide.secondary.search ?? {}}
                        tabIndex={active ? 0 : -1}
                        className="rounded-full border-2 border-white/70 px-5 py-2.5 text-sm font-semibold text-white sm:px-7 sm:py-3.5 sm:text-base backdrop-blur-sm transition-colors hover:bg-white hover:text-t-deep"
                      >
                        {slide.secondary.label}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        <p className="sr-only" aria-live="polite">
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

const primaryButton =
  "ank-btn inline-flex items-center gap-2 rounded-full bg-t-cta px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:scale-105 sm:px-7 sm:py-3.5 sm:text-base";
const headline =
  "mt-3 line-clamp-3 max-w-2xl text-balance sm:mt-4 font-display font-bold leading-tight tracking-tight";
const headlineLarge = "text-[clamp(24px,7.2vw,30px)] sm:text-[2.6rem] lg:text-[3.4rem]";
// A bilingual bulletin already has the Amharic headline above, so the English one steps down.
const headlineSmall = "text-[clamp(19px,5.6vw,23px)] sm:text-3xl lg:text-[2.6rem]";
