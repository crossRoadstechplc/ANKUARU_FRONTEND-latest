import Autoplay from "embla-carousel-autoplay";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/shared/components/ui/carousel";
import {
  HERO_AUTOPLAY_DELAY_MS,
  heroSlides,
  type HeroSlide,
} from "@/features/marketplace/data/hero-slides";
import { cn } from "@/shared/lib/utils";

const DESKTOP_OVERLAY =
  "linear-gradient(105deg, oklch(0.28 0.12 255 / 0.88) 0%, oklch(0.32 0.1 255 / 0.62) 48%, oklch(0.4 0.08 250 / 0.18) 100%)";
const MOBILE_OVERLAY =
  "linear-gradient(180deg, oklch(0.35 0.1 255 / 0.1) 12%, oklch(0.28 0.12 255 / 0.5) 52%, oklch(0.24 0.12 255 / 0.9) 100%)";

function usePrefersReducedMotion() {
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

function SlideMedia({
  slide,
  priority,
  active,
  reducedMotion,
}: {
  slide: HeroSlide;
  priority: boolean;
  active: boolean;
  reducedMotion: boolean;
}) {
  return (
    <picture className="absolute inset-0">
      <source media="(max-width: 767px)" srcSet={slide.imageMobile} />
      <img
        src={slide.image}
        alt={slide.imageAlt}
        width={1920}
        height={1080}
        decoding={priority ? "sync" : "async"}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        className={cn(
          "h-full w-full object-cover transition-transform ease-out",
          reducedMotion ? "duration-0" : "duration-[4500ms]",
          active && !reducedMotion ? "scale-105" : "scale-100",
        )}
        sizes="100vw"
      />
    </picture>
  );
}

function SlideContent({ slide, active }: { slide: HeroSlide; active: boolean }) {
  return (
    <div className="relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col justify-end px-4 pb-16 pt-24 sm:px-6 md:justify-center md:pb-20 md:pt-28">
      <div
        className={cn(
          "max-w-2xl text-left text-white transition-all duration-500 ease-out",
          active ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0 md:translate-y-4",
        )}
      >
        <p className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          ANKUARU
        </p>
        <h2 className="mt-4 font-display text-3xl font-bold leading-[1.08] tracking-tight sm:text-5xl md:text-6xl">
          {slide.headline}
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base md:text-lg">
          {slide.subheadline}
        </p>
      </div>
    </div>
  );
}

export function HeroCarousel() {
  const reducedMotion = usePrefersReducedMotion();
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  const plugins = useMemo(() => {
    if (reducedMotion) return [];
    return [
      Autoplay({
        delay: HERO_AUTOPLAY_DELAY_MS,
        stopOnInteraction: false,
        stopOnMouseEnter: true,
        stopOnFocusIn: true,
      }),
    ];
  }, [reducedMotion]);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => {
      setCurrent(api.selectedScrollSnap());
      setProgress(0);
    };
    onSelect();
    api.on("select", onSelect);
    api.on("reInit", onSelect);
    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api]);

  useEffect(() => {
    if (reducedMotion || !playing || !api) {
      setProgress(playing ? 100 : 0);
      return;
    }

    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const pct = Math.min(100, ((now - started) / HERO_AUTOPLAY_DELAY_MS) * 100);
      setProgress(pct);
      if (pct < 100) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [api, current, playing, reducedMotion]);

  useEffect(() => {
    if (!api || reducedMotion) return;

    const onPlay = () => {
      setPlaying(true);
      setProgress(0);
    };
    const onStop = () => setPlaying(false);
    const onTimer = () => setProgress(0);

    api.on("autoplay:play", onPlay);
    api.on("autoplay:stop", onStop);
    api.on("autoplay:timerset", onTimer);
    return () => {
      api.off("autoplay:play", onPlay);
      api.off("autoplay:stop", onStop);
      api.off("autoplay:timerset", onTimer);
    };
  }, [api, reducedMotion]);

  const resumeAutoplay = useCallback(() => {
    const autoplay = api?.plugins()?.autoplay;
    if (!autoplay || reducedMotion) return;
    autoplay.play();
    setPlaying(true);
  }, [api, reducedMotion]);

  const pauseAutoplay = useCallback(() => {
    api?.plugins()?.autoplay?.stop();
    setPlaying(false);
  }, [api]);

  const goTo = useCallback(
    (index: number) => {
      api?.scrollTo(index);
      pauseAutoplay();
      window.setTimeout(() => resumeAutoplay(), 2800);
    },
    [api, pauseAutoplay, resumeAutoplay],
  );

  const activeSlide = heroSlides[current];

  return (
    <section
      className="relative w-full overflow-hidden bg-t-primary"
      aria-label="ANKUARU featured market highlights"
      aria-roledescription="carousel"
      onMouseEnter={() => {
        if (!reducedMotion) pauseAutoplay();
      }}
      onMouseLeave={() => {
        if (!reducedMotion) resumeAutoplay();
      }}
    >
      <p className="sr-only" aria-live="polite">
        Slide {current + 1} of {heroSlides.length}
        {activeSlide ? `: ${activeSlide.headline}` : ""}
      </p>

      <Carousel
        setApi={setApi}
        opts={{
          loop: true,
          duration: reducedMotion ? 0 : 28,
          align: "start",
          dragFree: false,
        }}
        plugins={plugins}
        className="w-full touch-pan-y"
      >
        <CarouselContent className="-ml-0">
          {heroSlides.map((slide, index) => {
            const active = index === current;
            return (
              <CarouselItem
                key={slide.id}
                className="pl-0"
                aria-label={`Slide ${index + 1} of ${heroSlides.length}`}
                aria-hidden={!active}
              >
                <div className="relative h-[min(70vh,600px)] w-full min-h-[440px] md:h-[min(76vh,660px)]">
                  <SlideMedia
                    slide={slide}
                    priority={index === 0}
                    active={active}
                    reducedMotion={reducedMotion}
                  />
                  <div
                    className="absolute inset-0 md:hidden"
                    style={{ backgroundImage: MOBILE_OVERLAY }}
                    aria-hidden
                  />
                  <div
                    className="absolute inset-0 hidden md:block"
                    style={{ backgroundImage: DESKTOP_OVERLAY }}
                    aria-hidden
                  />
                  <SlideContent slide={slide} active={active} />
                </div>
              </CarouselItem>
            );
          })}
        </CarouselContent>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20">
          {!reducedMotion && (
            <div
              className="h-0.5 w-full bg-white/15"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
              aria-label="Slide autoplay progress"
            >
              <div
                className="h-full bg-white/80 transition-[width] duration-75 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          <div
            className="pointer-events-auto flex justify-center gap-1.5 py-4"
            role="tablist"
            aria-label="Slides"
          >
            {heroSlides.map((slide, index) => {
              const active = index === current;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-label={`Go to slide ${index + 1}`}
                  aria-current={active ? "true" : undefined}
                  className="inline-flex h-8 min-w-8 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  onClick={() => goTo(index)}
                >
                  <span
                    className={cn(
                      "block h-1.5 rounded-full transition-all duration-300",
                      active ? "w-7 bg-white" : "w-1.5 bg-white/40",
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </Carousel>
    </section>
  );
}
