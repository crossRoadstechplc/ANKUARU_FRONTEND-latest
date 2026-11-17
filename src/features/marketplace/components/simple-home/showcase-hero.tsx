import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { heroSlides } from "@/features/marketplace/data/hero-slides";
import { formatNewsDate, type NewsItem } from "@/features/marketplace/data/news";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";
import { FallbackImage } from "@/shared/components/ui/fallback-image";
import { LoadingRegion, Skeleton } from "@/shared/components/ui/skeleton";

/** The hero moves on to the next slide every 15 seconds, leaving time to read it. */
const SLIDE_MS = 15000;
const heroClassName =
  "relative isolate -mt-[61px] h-[clamp(300px,54svh,450px)] sm:h-[min(82vh,680px)] sm:min-h-[520px] lg:h-[min(88vh,760px)] lg:min-h-[580px] overflow-hidden bg-t-deep text-white";

type Slide = {
  id: string;
  headline: string;
  /** Amharic headline and period, shown above the English ones on bilingual bulletins. */
  headlineAm?: string | undefined;
  periodAm?: string | undefined;
  text: string;
  /** The story's own photo; may be missing or broken. */
  image: string | null | undefined;
  /** Shown when `image` is missing or fails to load. */
  fallback: string;
  imageMobile?: string;
  /** News slides open their own story page. */
  newsId?: string | undefined;
  primary: {
    label: string;
    to: "/explore/offers" | "/post" | "/news";
    search?: object | undefined;
  };
  secondary?: { label: string; to: "/explore/offers" | "/post"; search?: object | undefined };
};

function buildSlides(news: NewsItem[]): Slide[] {
  const brand: Slide[] = heroSlides.map((s) => ({
    id: s.id,
    headline: s.headline,
    text: s.subheadline,
    image: s.image,
    fallback: s.image,
    imageMobile: s.imageMobile,
    primary: { label: s.primaryCta.label, to: s.primaryCta.to, search: s.primaryCta.search },
    ...(s.secondaryCta && {
      secondary: {
        label: s.secondaryCta.label,
        to: s.secondaryCta.to,
        search: s.secondaryCta.search,
      },
    }),
  }));
  const stories: Slide[] = [...news]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 10)
    .map((n, i) => ({
      id: `news-${n.id}`,
      headline: n.title,
      headlineAm: n.titleAm,
      periodAm: n.periodAm,
      text: n.period ?? formatNewsDate(n.publishedAt),
      image: n.imageUrl,
      // No usable photo: one of the brand hero photos, rotating so neighbours differ.
      fallback: heroSlides[i % heroSlides.length]!.image,
      newsId: n.id,
      primary: { label: "Read the story", to: "/news" },
    }));
  // The hero is for news; the brand slides only show when there is no news at all.
  return stories.length > 0 ? stories : brand;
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

/** Full-bleed hero under the transparent header: cross-fading slides of promises and news. */
export function ShowcaseHero({
  news,
  isPending = false,
}: {
  news: NewsItem[];
  isPending?: boolean;
}) {
  if (isPending) {
    return (
      <LoadingRegion label="Loading news…" className={heroClassName}>
        <div className="mx-auto flex h-full max-w-6xl flex-col justify-end px-4 pb-12 pt-[72px] min-[400px]:px-5 min-[400px]:pb-16 sm:justify-center sm:px-6 sm:pb-24 sm:pt-24">
          <div className="w-full max-w-2xl">
            <Skeleton className="h-10 w-full bg-white/20 sm:h-16" />
            <Skeleton className="mt-3 h-10 w-3/4 bg-white/20 sm:h-16" />
            <Skeleton className="mt-6 h-5 w-40 bg-white/20" />
            <Skeleton className="mt-7 h-12 w-40 rounded-full bg-white/20" />
          </div>
        </div>
        <div aria-hidden className="absolute inset-x-0 bottom-6 sm:bottom-10">
          <div className="mx-auto flex max-w-6xl gap-2 px-5 sm:px-6">
            <Skeleton className="h-1.5 w-12 rounded-full bg-white/20" />
            <Skeleton className="h-1.5 w-6 rounded-full bg-white/20" />
            <Skeleton className="h-1.5 w-6 rounded-full bg-white/20" />
          </div>
        </div>
      </LoadingRegion>
    );
  }

  return <ShowcaseSlides news={news} />;
}

function ShowcaseSlides({ news }: { news: NewsItem[] }) {
  const { t } = useLanguage();
  const slides = buildSlides(news);
  const count = slides.length;
  const reduced = useReducedMotion();
  const [current, setCurrent] = useState(0);
  const [interacting, setInteracting] = useState(false);
  const gesture = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const dragged = useRef(false);
  const scrollControlRef = useRef<HTMLDivElement>(null);

  /** Scrolls to whatever follows the hero (the market for traders, tenders for visitors). */
  const scrollToNext = () => {
    const next = scrollControlRef.current?.nextElementSibling;
    if (!next) return;
    // Land just below the sticky site header.
    const top = next.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
  };
  // Moves on by itself (swipe to change slides); reduced motion keeps it still.
  const running = !reduced && !interacting && count > 1;

  const go = useCallback((i: number) => setCurrent(((i % count) + count) % count), [count]);

  // Keep the index valid when news arrives and the slide list grows.
  useEffect(() => {
    if (current >= count) setCurrent(0);
  }, [count, current]);

  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => go(current + 1), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [running, current, go]);

  return (
    <>
      <section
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
              {/* Every photo fills the whole hero: cropped as needed, never letterboxed. */}
              <picture className="absolute inset-0 block h-full w-full overflow-hidden">
                {slide.imageMobile && (
                  <source media="(max-width: 767px)" srcSet={slide.imageMobile} />
                )}
                <FallbackImage
                  src={slide.image}
                  fallback={slide.fallback}
                  alt=""
                  loading={index === 0 ? "eager" : "lazy"}
                  fetchPriority={index === 0 ? "high" : "auto"}
                  style={{ objectFit: "cover", objectPosition: "center" }}
                  className={cn(
                    "absolute inset-0 h-full w-full max-w-none object-cover object-center ease-out",
                    reduced ? "" : "transition-transform duration-[15500ms]",
                    active && !reduced ? "scale-110" : "scale-100",
                  )}
                />
              </picture>
              <div className="absolute inset-0 ank-hero-scrim" />
              <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-t-deep/70 to-transparent" />

              <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-end px-4 pb-12 pt-[72px] min-[400px]:px-5 min-[400px]:pb-16 sm:justify-center sm:px-6 sm:pb-24 sm:pt-24">
                <div className="max-w-2xl">
                  {slide.headlineAm && (
                    <div className={cn(reveal(active, reduced), "delay-150")}>
                      <SmallLine
                        lang="am"
                        className={cn(
                          "mt-4 font-bold",
                          // Alone, it is the slide's headline and needs a headline's size.
                          repeated
                            ? "line-clamp-3 text-balance text-[clamp(20px,5.8vw,24px)] leading-tight sm:text-3xl lg:text-4xl"
                            : "text-[clamp(14px,4.2vw,16px)] leading-snug sm:text-xl lg:text-2xl",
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
                      "mt-3 line-clamp-2 max-w-xl text-sm text-white/85 sm:text-base",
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
                    {slide.newsId ? (
                      <Link
                        to="/news/$newsId"
                        params={{ newsId: slide.newsId }}
                        tabIndex={active ? 0 : -1}
                        className={primaryButton}
                      >
                        {t("hero.readStory")}
                      </Link>
                    ) : (
                      <Link
                        to={slide.primary.to}
                        search={slide.primary.search ?? {}}
                        tabIndex={active ? 0 : -1}
                        className={primaryButton}
                      >
                        {slide.primary.label}
                      </Link>
                    )}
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
      </section>

      <div
        ref={scrollControlRef}
        className="relative z-20 -mt-7 flex justify-center px-5 pb-5 sm:pb-6"
      >
        <button
          type="button"
          onClick={scrollToNext}
          aria-label={t("hero.exploreMoreLabel")}
          className="grid h-14 w-14 cursor-pointer place-items-center border-0 bg-transparent text-white transition-opacity duration-200 hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary motion-reduce:transition-none"
        >
          <ChevronDown
            className="h-10 w-10 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] motion-safe:animate-bounce"
            aria-hidden
          />
        </button>
      </div>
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
const headlineLarge = "text-[clamp(22px,6.8vw,28px)] sm:text-4xl lg:text-5xl";
// A bilingual bulletin already has the Amharic headline above, so the English one steps down.
const headlineSmall = "text-[clamp(18px,5.2vw,22px)] sm:text-3xl lg:text-4xl";
