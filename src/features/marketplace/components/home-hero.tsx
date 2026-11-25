import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Handshake,
  Megaphone,
  Pause,
  Play,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Carousel, CarouselContent, CarouselItem } from "@/shared/components/ui/carousel";
import { formatNewsDate, type NewsItem } from "@/features/marketplace/data/news";
import { useCarouselAutoplay } from "@/shared/hooks/use-carousel-autoplay";
import { cn } from "@/shared/lib/utils";

type HomeHighlight = { kind: "news"; id: string; news: NewsItem };

const PROMISES = [
  { icon: Megaphone, label: "Free to post" },
  { icon: BadgeCheck, label: "Verified traders" },
  { icon: Handshake, label: "Deal directly" },
];

// Room for the sticky header above and the overlapping buy/sell card below.
const SLIDE_SPACING = "px-5 pb-24 pt-28 sm:px-6 sm:pb-28 sm:pt-32";

/**
 * Latest news, one story at a time. With nothing to feature it falls back to a
 * calm static intro; either way the buy/sell choice below is the page's main action.
 */
export function HomeHero({ news }: { news?: NewsItem[] } = {}) {
  const items: HomeHighlight[] = [...(news ?? [])]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 3)
    .map((item) => ({ kind: "news" as const, id: item.id, news: item }));
  return <StaticHero newsItems={items} />;
}

const HERO_IMAGES = [
  "/hero/photo_1_2026-11-25_11-40-52.jpg",
  "/hero/photo_2_2026-11-25_11-40-52.jpg",
  "/hero/photo_3_2026-11-25_11-40-52.jpg",
  "/hero/photo_4_2026-11-25_11-40-52.jpg",
  "/hero/photo_5_2026-11-25_11-40-52.jpg",
  "/hero/photo_5_2024-12-03_12-48-29.jpg",
  "/hero/photo_6_2026-11-25_11-40-52.jpg",
  "/hero/photo_7_2026-11-25_11-40-52.jpg",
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

function StaticHero({ newsItems = [] }: { newsItems?: HomeHighlight[] }) {
  const [userPaused, setUserPaused] = useState(false);
  const { api, playing, reducedMotion, setApi, ...pauseHandlers } = useCarouselAutoplay(5000, {
    paused: userPaused,
  });
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!api) return;
    const update = () => setCurrent(api.selectedScrollSnap());
    update();
    api.on("select", update);
    api.on("reInit", update);
    return () => {
      api.off("select", update);
      api.off("reInit", update);
    };
  }, [api]);

  return (
    <section
      aria-labelledby="home-heading"
      aria-roledescription="carousel"
      className="relative isolate -mt-[69px] overflow-hidden bg-t-deep text-white"
    >
      <Carousel
        setApi={setApi}
        opts={{ loop: true, duration: reducedMotion ? 0 : 30 }}
        aria-label="Hero images"
        {...pauseHandlers}
      >
        <CarouselContent className="ml-0">
          {HERO_IMAGES.map((src, index) => (
            <CarouselItem
              key={src}
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${HERO_IMAGES.length}`}
              className="relative min-h-[32rem] pl-0 sm:min-h-[40rem]"
            >
              <img
                src={src}
                alt=""
                width={1536}
                height={1024}
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                className="absolute inset-0 -z-20 h-full w-full object-cover"
              />
              <div className="absolute inset-0 -z-10 ank-hero-scrim" />
              <div className={cn("mx-auto max-w-4xl", SLIDE_SPACING)}>
                {newsItems[index] ? (
                  <Slide item={newsItems[index]!} />
                ) : (
                  <>
                    <p className="text-sm font-semibold text-white/80">Ethiopian commodity marketplace</p>
                    <h1
                      id="home-heading"
                      className="mt-3 max-w-2xl text-balance font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl"
                    >
                      Find your next trade.
                    </h1>
                    <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
                      Coffee, sesame, pulses, spices and grains. Tell us what you want to do and
                      we'll show you the right listings.
                    </p>
                    <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-white/85">
                      {PROMISES.map(({ icon: Icon, label }) => (
                        <li key={label} className="inline-flex items-center gap-1.5">
                          <Icon className="h-4 w-4 text-lime-200" aria-hidden />
                          {label}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      <div className="pointer-events-none absolute inset-x-0 bottom-[5.5rem] sm:bottom-24">
        <div className="pointer-events-auto mx-auto flex max-w-4xl items-center gap-2 px-5 sm:px-6">
          <HeroControl label="Previous" onClick={() => api?.scrollPrev()}>
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </HeroControl>
          <div className="flex gap-1.5">
            {HERO_IMAGES.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => api?.scrollTo(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === current ? "w-6 bg-white" : "w-1.5 bg-white/40 hover:bg-white/70",
                )}
              />
            ))}
          </div>
          <HeroControl label="Next" onClick={() => api?.scrollNext()}>
            <ChevronRight className="h-5 w-5" aria-hidden />
          </HeroControl>
          {!reducedMotion && (
            <HeroControl
              label={userPaused ? "Play slideshow" : "Pause slideshow"}
              onClick={() => setUserPaused((p) => !p)}
            >
              {userPaused || !playing ? (
                <Play className="h-4 w-4" aria-hidden />
              ) : (
                <Pause className="h-4 w-4" aria-hidden />
              )}
            </HeroControl>
          )}
        </div>
      </div>
    </section>
  );
}

// Room for the sticky header above, and for the controls and overlapping card below.
const SLIDE_LAYOUT =
  "mx-auto flex min-h-[30rem] max-w-6xl flex-col justify-center px-5 pb-36 pt-24 sm:min-h-[36rem] sm:px-6 sm:pb-40 sm:pt-28";

function HighlightsCarousel({ items }: { items: HomeHighlight[] }) {
  const [userPaused, setUserPaused] = useState(false);
  const { api, playing, reducedMotion, setApi, ...pauseHandlers } = useCarouselAutoplay(7000, {
    paused: userPaused,
  });
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!api) return;
    const update = () => setCurrent(api.selectedScrollSnap());
    update();
    api.on("select", update);
    api.on("reInit", update);
    return () => {
      api.off("select", update);
      api.off("reInit", update);
    };
  }, [api]);

  return (
    <section
      aria-labelledby="home-heading"
      aria-roledescription="carousel"
      className="relative isolate -mt-[69px] overflow-hidden bg-t-deep text-white"
    >
      <h1 id="home-heading" className="sr-only">
        Find your next trade.
      </h1>
      <Carousel
        setApi={setApi}
        opts={{ loop: true, duration: reducedMotion ? 0 : 30 }}
        aria-label="Latest news"
        {...pauseHandlers}
      >
        <CarouselContent className="ml-0">
          {items.map((item, index) => (
            <CarouselItem
              key={item.id}
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${items.length}`}
              className="relative pl-0"
            >
              <img
                src={item.news.imageUrl ?? "/hero/coffee.jpg"}
                alt=""
                width={1536}
                height={1024}
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                className="absolute inset-0 -z-20 h-full w-full object-cover"
              />
              <div className="absolute inset-0 -z-10 ank-hero-scrim" />
              <div className={SLIDE_LAYOUT}>
                <div className="max-w-2xl">
                  <Slide item={item} />
                </div>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      <div className="pointer-events-none absolute inset-x-0 bottom-[5.5rem] sm:bottom-24">
        <div className="pointer-events-auto mx-auto flex max-w-6xl items-center gap-2 px-5 sm:px-6">
          <HeroControl label="Previous" onClick={() => api?.scrollPrev()}>
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </HeroControl>
          <span
            className="min-w-12 text-center text-sm font-semibold tabular-nums"
            aria-live="polite"
          >
            {current + 1} / {items.length}
          </span>
          <HeroControl label="Next" onClick={() => api?.scrollNext()}>
            <ChevronRight className="h-5 w-5" aria-hidden />
          </HeroControl>
          {!reducedMotion && (
            <HeroControl
              label={userPaused ? "Play slideshow" : "Pause slideshow"}
              onClick={() => setUserPaused((paused) => !paused)}
            >
              {userPaused || !playing ? (
                <Play className="h-4 w-4" aria-hidden />
              ) : (
                <Pause className="h-4 w-4" aria-hidden />
              )}
            </HeroControl>
          )}
        </div>
      </div>
    </section>
  );
}

function HeroControl({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="ank-btn grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-md hover:bg-white/25"
    >
      {children}
    </button>
  );
}

/** Headline and date; bilingual bulletins lead with the Amharic headline and period. */
function Slide({ item: { news } }: { item: HomeHighlight }) {
  return (
    <>
      <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-sm font-semibold ring-1 ring-white/25 backdrop-blur">
        News · {news.category}
      </span>
      {news.titleAm && (
        <>
          <p lang="am" className="mt-3 max-w-2xl text-xl font-bold leading-snug sm:text-2xl">
            {news.titleAm}
          </p>
          {news.periodAm && (
            <p lang="am" className="mt-1 text-sm font-medium text-white/80 sm:text-base">
              {news.periodAm}
            </p>
          )}
        </>
      )}
      <h2 className={cn(slideTitle, news.titleAm && "mt-4 text-2xl sm:text-3xl lg:text-4xl")}>
        {news.title}
      </h2>
      <p className="mt-1 text-sm font-medium text-white/80 sm:text-base">
        {news.period ?? formatNewsDate(news.publishedAt)}
      </p>
      <Link to="/news" className={slideButton}>
        Read the story
        <ArrowRight className="ank-arrow h-4 w-4" aria-hidden />
      </Link>
    </>
  );
}

const slideTitle =
  "mt-3 line-clamp-2 text-balance font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl";
const slideButton =
  "ank-btn mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-t-cta px-6 text-base font-bold text-white";
