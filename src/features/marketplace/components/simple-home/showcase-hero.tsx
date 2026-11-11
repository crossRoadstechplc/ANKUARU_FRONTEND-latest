import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { heroSlides } from "@/features/marketplace/data/hero-slides";
import { formatNewsDate, type NewsItem } from "@/features/marketplace/data/news";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";
import { LoadingRegion, Skeleton } from "@/shared/components/ui/skeleton";

/** The hero moves on to the next slide every 8 seconds. */
const SLIDE_MS = 8000;
const heroClassName =
  "relative isolate -mt-[61px] h-[min(78vh,560px)] min-h-[460px] sm:h-[min(82vh,680px)] sm:min-h-[520px] overflow-hidden bg-t-deep text-white";

type Slide = {
  id: string;
  headline: string;
  /** Amharic headline and period, shown above the English ones on bilingual bulletins. */
  headlineAm?: string | undefined;
  periodAm?: string | undefined;
  text: string;
  image: string;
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
    .slice(0, 5)
    .map((n, i) => ({
      id: `news-${n.id}`,
      headline: n.title,
      headlineAm: n.titleAm,
      periodAm: n.periodAm,
      text: n.period ?? formatNewsDate(n.publishedAt),
      image: n.imageUrl ?? brand[i % brand.length]!.image,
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
        <div className="mx-auto flex h-full max-w-6xl flex-col justify-end px-5 pb-20 pt-24 sm:justify-center sm:px-6 sm:pb-24">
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
  const [userPaused, setUserPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  // Keeps moving even under the mouse; only the pause button (or reduced motion) stops it.
  const running = !reduced && !userPaused && count > 1;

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
    <section
      aria-roledescription="carousel"
      aria-label="Highlights"
      className={heroClassName}
      onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const start = touchX.current;
        const end = e.changedTouches[0]?.clientX;
        touchX.current = null;
        if (start == null || end == null || Math.abs(end - start) < 40) return;
        go(current + (end < start ? 1 : -1));
      }}
    >
      {slides.map((slide, index) => {
        const active = index === current;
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
            <picture>
              {slide.imageMobile && (
                <source media="(max-width: 767px)" srcSet={slide.imageMobile} />
              )}
              <img
                src={slide.image}
                alt=""
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                className={cn(
                  "absolute inset-0 h-full w-full object-cover ease-out",
                  reduced ? "" : "transition-transform duration-[8500ms]",
                  active && !reduced ? "scale-110" : "scale-100",
                )}
              />
            </picture>
            <div className="absolute inset-0 ank-hero-scrim" />
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-t-deep/70 to-transparent" />

            <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-end px-5 pb-20 pt-24 sm:justify-center sm:px-6 sm:pb-24">
              <div className="max-w-2xl">
                {slide.headlineAm && (
                  <div className={cn(reveal(active, reduced), "delay-150")}>
                    <p
                      lang="am"
                      className="mt-4 text-base font-bold leading-snug sm:text-xl lg:text-2xl"
                    >
                      {slide.headlineAm}
                    </p>
                    {slide.periodAm && (
                      <p lang="am" className="mt-1 text-xs font-medium text-white/80 sm:text-sm">
                        {slide.periodAm}
                      </p>
                    )}
                  </div>
                )}
                {index === 0 ? (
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
                    "mt-6 flex flex-wrap gap-3 sm:mt-8",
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

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => go(current - 1)}
            className={cn(arrow, "left-4 lg:left-8")}
          >
            <ChevronLeft className="h-6 w-6" aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => go(current + 1)}
            className={cn(arrow, "right-4 lg:right-8")}
          >
            <ChevronRight className="h-6 w-6" aria-hidden />
          </button>

          {/* Dots double as progress bars for the running slide. */}
          <div className="absolute inset-x-0 bottom-6 z-20 sm:bottom-10">
            <div className="mx-auto flex max-w-6xl items-center gap-2 px-5 sm:px-6">
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Go to slide ${index + 1}`}
                  aria-current={index === current ? "true" : undefined}
                  onClick={() => go(index)}
                  className={cn(
                    "relative h-1.5 overflow-hidden rounded-full bg-white/35 transition-all duration-300 hover:bg-white/60",
                    index === current ? "w-12" : "w-6",
                  )}
                >
                  {index === current && (
                    <span
                      key={`${current}-${running}`}
                      className="absolute inset-y-0 left-0 rounded-full bg-t-cta"
                      style={
                        running
                          ? { animation: `ank-hero-progress ${SLIDE_MS}ms linear forwards` }
                          : { width: "100%" }
                      }
                    />
                  )}
                </button>
              ))}
              {!reduced && (
                <button
                  type="button"
                  aria-label={userPaused ? "Play slideshow" : "Pause slideshow"}
                  onClick={() => setUserPaused((p) => !p)}
                  className="ml-2 grid h-8 w-8 place-items-center rounded-full bg-white/15 ring-1 ring-white/30 backdrop-blur hover:bg-white/25"
                >
                  {userPaused ? (
                    <Play className="h-3.5 w-3.5" aria-hidden />
                  ) : (
                    <Pause className="h-3.5 w-3.5" aria-hidden />
                  )}
                </button>
              )}
            </div>
          </div>
        </>
      )}

      <p className="sr-only" aria-live="polite">
        Slide {current + 1} of {count}: {slides[current]?.headline}
      </p>
      <style>{`@keyframes ank-hero-progress { from { width: 0% } to { width: 100% } }`}</style>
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

const primaryButton =
  "ank-btn inline-flex items-center gap-2 rounded-full bg-t-cta px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:scale-105 sm:px-7 sm:py-3.5 sm:text-base";
const headline =
  "mt-4 line-clamp-3 max-w-2xl text-balance font-display font-bold leading-tight tracking-tight";
const headlineLarge = "text-[26px] sm:text-4xl lg:text-5xl";
// A bilingual bulletin already has the Amharic headline above, so the English one steps down.
const headlineSmall = "text-xl sm:text-3xl lg:text-4xl";
const arrow =
  "absolute top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-md transition-colors hover:bg-white/30 md:grid";
