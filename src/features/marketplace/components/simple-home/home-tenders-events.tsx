import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  fetchPublicEvents,
  fetchPublicNews,
  fetchPublicTenders,
  HOME_CONTENT_LIMIT,
} from "@/features/admin/api/content.api";
import type { NewsItem } from "@/features/marketplace/data/news";
import { formatNewsDate } from "@/features/marketplace/data/news";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/shared/components/ui/carousel";
import { contentFallback } from "@/features/marketplace/lib/fallback-images";
import { FallbackImage } from "@/shared/components/ui/fallback-image";
import { queryKeys } from "@/shared/api/query-keys";
import { cn } from "@/shared/lib/utils";
import { ContentFeedSkeleton } from "@/features/marketplace/components/skeletons/content-feed-skeleton";

type ContentKind = "tender" | "event" | "news";

function ContentCard({
  item,
  kind,
  compact = false,
}: {
  item: NewsItem;
  kind: ContentKind;
  /** A shorter card: smaller photo and title. */
  compact?: boolean;
}) {
  const card = (
    <>
      <div
        className={cn(
          "relative overflow-hidden bg-gradient-to-br from-t-soft to-t-bg",
          compact ? "aspect-[2/1]" : "aspect-[16/9]",
        )}
      >
        <FallbackImage
          src={item.imageUrl}
          fallback={contentFallback(kind)}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/40 to-transparent" />
      </div>
      <div className={cn("flex flex-1 flex-col", compact ? "px-3 pb-3 pt-2.5" : "px-4 pb-4 pt-3")}>
        <h3
          className={cn(
            "line-clamp-2 font-semibold leading-snug text-t-ink transition-colors group-hover:text-t-primary",
            compact ? "text-sm" : "text-[15px]",
          )}
        >
          {item.title}
        </h3>
        <div
          className={cn(
            "mt-auto flex items-center justify-between gap-2",
            compact ? "pt-2" : "pt-3",
          )}
        >
          <time dateTime={item.publishedAt} className="text-xs text-t-muted">
            {formatNewsDate(item.publishedAt)}
          </time>
        </div>
      </div>
    </>
  );

  const className =
    "group flex h-full flex-col overflow-hidden rounded-2xl border border-t-border bg-t-surface shadow-[var(--ank-elev)] transition-shadow duration-300 hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary";

  if (kind === "news") {
    return (
      <Link to="/news/$newsId" params={{ newsId: item.id }} className={className}>
        {card}
      </Link>
    );
  }
  return kind === "tender" ? (
    <Link to="/tenders/$tenderId" params={{ tenderId: item.id }} className={className}>
      {card}
    </Link>
  ) : (
    <Link to="/events/$eventId" params={{ eventId: item.id }} className={className}>
      {card}
    </Link>
  );
}

function FeedContents({
  items,
  isPending,
  error,
  kind,
}: {
  items: NewsItem[] | undefined;
  isPending: boolean;
  error: Error | null;
  kind: ContentKind;
}) {
  const label = kind === "tender" ? "tenders" : kind === "event" ? "events" : "news stories";
  const heading = kind === "tender" ? "Tenders" : kind === "event" ? "Events" : "News";

  if (isPending) {
    return <ContentFeedSkeleton label={`Loading ${label}…`} carousel />;
  }
  if (error) {
    return (
      <p role="alert" className="text-sm text-t-muted">
        {heading} could not be loaded right now.
      </p>
    );
  }
  if (!items?.length) {
    return <p className="text-sm text-t-muted">No published {label} right now.</p>;
  }

  return (
    <Carousel
      opts={{ align: "start", containScroll: "trimSnaps", dragFree: true }}
      aria-label={`Published ${label}`}
      className="cursor-grab touch-pan-y active:cursor-grabbing"
    >
      <CarouselContent className="-ml-4 py-3">
        {items.map((item) => (
          <CarouselItem
            key={item.id}
            className="basis-[70%] pl-4 sm:basis-[45%] md:basis-[33.3%] lg:basis-[25%]"
          >
            <ContentCard item={item} kind={kind} />
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious className="-left-3 hidden border-t-border bg-t-surface text-t-ink sm:flex" />
      <CarouselNext className="-right-3 hidden border-t-border bg-t-surface text-t-ink sm:flex" />
    </Carousel>
  );
}

export function HomeTendersEvents() {
  const tenders = useQuery({
    queryKey: queryKeys.content.tendersPreview(HOME_CONTENT_LIMIT),
    queryFn: () => fetchPublicTenders(HOME_CONTENT_LIMIT),
    refetchInterval: 5 * 60_000,
  });
  const events = useQuery({
    queryKey: queryKeys.content.eventsPreview(HOME_CONTENT_LIMIT),
    queryFn: () => fetchPublicEvents(HOME_CONTENT_LIMIT),
    refetchInterval: 5 * 60_000,
  });

  return (
    <>
      <section
        className="mx-auto mt-12 max-w-6xl px-4 sm:mt-16 sm:px-5"
        aria-labelledby="home-tenders"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2
              id="home-tenders"
              className="font-display text-2xl font-semibold text-t-ink sm:text-3xl"
            >
              Tenders
            </h2>
          </div>
          <Link
            to="/tenders"
            className="inline-flex items-center gap-0.5 text-sm font-medium text-t-muted transition-colors hover:text-t-primary"
          >
            See all
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <FeedContents
          items={tenders.data}
          isPending={tenders.isPending}
          error={tenders.error}
          kind="tender"
        />
      </section>

      <section
        className="mx-auto mt-12 max-w-6xl px-4 sm:mt-16 sm:px-5"
        aria-labelledby="home-events"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2
              id="home-events"
              className="font-display text-2xl font-semibold text-t-ink sm:text-3xl"
            >
              Events
            </h2>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-0.5 text-sm font-medium text-t-muted transition-colors hover:text-t-primary"
          >
            See all
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <FeedContents
          items={events.data}
          isPending={events.isPending}
          error={events.error}
          kind="event"
        />
      </section>
    </>
  );
}

/** How many stories the home news banner holds. */
const HOME_NEWS_LIMIT = 6;
/** How long each story stays before the banner moves on. */
const NEWS_AUTO_MS = 5000;

/**
 * The latest news as a sideways-scrolling banner: wide photo cards with the title over
 * the picture. Swipe on phones; the arrows (or a trackpad) on larger screens.
 */
export function HomeNews() {
  const news = useQuery({
    queryKey: queryKeys.content.newsPreview(HOME_NEWS_LIMIT),
    queryFn: () => fetchPublicNews(HOME_NEWS_LIMIT),
    refetchInterval: 5 * 60_000,
  });
  const rail = useRef<HTMLUListElement>(null);
  /** Moves the banner by about one card. */
  const scrollBy = (direction: 1 | -1) => {
    const el = rail.current;
    if (!el) return;
    const card = el.querySelector("li");
    el.scrollBy({
      left: direction * ((card?.clientWidth ?? el.clientWidth) + 16),
      behavior: "smooth",
    });
  };
  const items = news.data?.slice(0, HOME_NEWS_LIMIT) ?? [];
  /** Held while the visitor is pointing at, touching or tabbing through the banner. */
  const [held, setHeld] = useState(false);

  // Moves on by itself, back to the first story after the last; reduced motion keeps it still.
  useEffect(() => {
    const el = rail.current;
    if (!el || held || items.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
      if (atEnd) el.scrollTo({ left: 0, behavior: "smooth" });
      else scrollBy(1);
    }, NEWS_AUTO_MS);
    return () => window.clearInterval(timer);
  }, [held, items.length]);

  return (
    <section className="mx-auto mt-12 max-w-6xl px-4 sm:mt-16 sm:px-5" aria-labelledby="home-news">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="home-news" className="font-display text-2xl font-semibold text-t-ink sm:text-3xl">
          News
        </h2>
        <div className="flex items-center gap-2">
          <Link
            to="/news"
            className="mr-1 inline-flex items-center gap-0.5 text-sm font-medium text-t-muted transition-colors hover:text-t-primary"
          >
            See all
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => scrollBy(-1)}
                aria-label="Previous stories"
                className="hidden h-9 w-9 place-items-center rounded-full border border-t-border bg-t-surface text-t-ink transition-colors hover:bg-t-soft sm:grid"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => scrollBy(1)}
                aria-label="Next stories"
                className="hidden h-9 w-9 place-items-center rounded-full border border-t-border bg-t-surface text-t-ink transition-colors hover:bg-t-soft sm:grid"
              >
                <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            </>
          )}
        </div>
      </div>
      {news.isPending || news.error || !items.length ? (
        <FeedContents items={news.data} isPending={news.isPending} error={news.error} kind="news" />
      ) : (
        <ul
          ref={rail}
          aria-label="Latest news"
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onTouchStart={() => setHeld(true)}
          onTouchEnd={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false);
          }}
          className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-5 sm:scroll-px-5 sm:px-5 [&::-webkit-scrollbar]:hidden"
        >
          {items.map((item) => (
            <li
              key={item.id}
              className="w-[85%] shrink-0 snap-start sm:w-[60%] lg:w-[calc(50%-0.5rem)]"
            >
              <Link
                to="/news/$newsId"
                params={{ newsId: item.id }}
                className="group relative block aspect-[2/1] overflow-hidden rounded-2xl lg:aspect-[3/1] bg-t-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
              >
                <FallbackImage
                  src={item.imageUrl}
                  fallback={contentFallback("news")}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {/* Dark at the foot so the white title always reads, whatever the photo. */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
                  <time
                    dateTime={item.publishedAt}
                    className="text-xs font-medium text-white/80 sm:text-sm"
                  >
                    {formatNewsDate(item.publishedAt)}
                  </time>
                  <h3 className="mt-0.5 line-clamp-2 font-display text-base font-semibold leading-snug text-white sm:text-lg">
                    {item.title}
                  </h3>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
