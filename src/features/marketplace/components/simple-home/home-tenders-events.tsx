import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock3 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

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
  /** A shorter card: smaller photo and title, no source line. */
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
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/40 to-transparent" />
      </div>
      <div className={cn("flex flex-1 flex-col", compact ? "px-3 pb-3 pt-2.5" : "px-4 pb-4 pt-3")}>
        <h3
          className={cn(
            "line-clamp-2 font-display font-bold leading-snug text-t-ink",
            compact ? "text-sm" : "text-base",
          )}
        >
          {item.title}
        </h3>
        {!compact && <p className="mt-2 truncate text-xs text-t-muted">{item.source}</p>}
        <div
          className={cn(
            "mt-auto flex items-center justify-between gap-2",
            compact ? "pt-2" : "pt-3",
          )}
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-t-ink">
            <Clock3 className="h-3.5 w-3.5 shrink-0 text-t-primary" aria-hidden />
            <time dateTime={item.publishedAt}>{formatNewsDate(item.publishedAt)}</time>
          </span>
          <span className="rounded-full bg-t-cta px-3 py-1 text-xs font-semibold text-white transition-transform group-hover:scale-105">
            {kind === "news" ? "Read" : "View"}
          </span>
        </div>
      </div>
    </>
  );

  const className =
    "group flex h-full flex-col overflow-hidden rounded-2xl border border-t-border bg-t-surface transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary";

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
      <p role="alert" className="text-sm text-red-600">
        {heading} could not be loaded: {error.message}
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
      <CarouselContent className="-ml-4 py-2">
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
        className="mx-auto mt-16 max-w-6xl px-4 sm:mt-24 sm:px-5"
        aria-labelledby="home-tenders"
      >
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
          <div>
            <h2
              id="home-tenders"
              className="font-display text-2xl font-bold text-t-ink sm:text-4xl"
            >
              Tenders
            </h2>
          </div>
          <Link to="/tenders" className="text-sm font-semibold text-t-primary hover:underline">
            See all tenders <ArrowRight className="inline h-3.5 w-3.5" aria-hidden />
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
        className="mx-auto mt-16 max-w-6xl px-4 sm:mt-24 sm:px-5"
        aria-labelledby="home-events"
      >
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
          <div>
            <h2 id="home-events" className="font-display text-2xl font-bold text-t-ink sm:text-4xl">
              Events
            </h2>
          </div>
          <Link to="/events" className="text-sm font-semibold text-t-primary hover:underline">
            See all events <ArrowRight className="inline h-3.5 w-3.5" aria-hidden />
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

/** The latest news stories, under the listings on the home page. */
export function HomeNews() {
  const news = useQuery({
    queryKey: queryKeys.content.newsPreview(HOME_CONTENT_LIMIT),
    queryFn: () => fetchPublicNews(HOME_CONTENT_LIMIT),
    refetchInterval: 5 * 60_000,
  });

  return (
    <section className="mx-auto mt-12 max-w-5xl px-4 sm:mt-16 sm:px-5" aria-labelledby="home-news">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
        <h2 id="home-news" className="font-display text-2xl font-bold text-t-ink sm:text-3xl">
          News
        </h2>
        <Link to="/news" className="text-sm font-semibold text-t-primary hover:underline">
          See all news <ArrowRight className="inline h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
      {news.isPending || news.error || !news.data?.length ? (
        <FeedContents items={news.data} isPending={news.isPending} error={news.error} kind="news" />
      ) : (
        <NewsGrid items={news.data} />
      )}
    </section>
  );
}

/** How long each story stays in the large spot before the next one takes it. */
const NEWS_HIGHLIGHT_MS = 6000;

/**
 * One story large, the rest beside and below it: on wide screens the highlighted
 * story takes two columns and two rows of a three-column grid. The highlight moves
 * on to the next story by itself (pausing while the pointer is over the grid).
 */
function NewsGrid({ items }: { items: NewsItem[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = items.length;

  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setActive((i) => (i + 1) % count), NEWS_HIGHLIGHT_MS);
    return () => window.clearTimeout(timer);
  }, [active, paused, count]);

  const index = active % Math.max(count, 1);
  const lead = items[index];
  // The others keep their order, starting after the highlighted story.
  const rest = [...items.slice(index + 1), ...items.slice(0, index)];
  if (!lead) return null;
  return (
    <div
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Link
        key={lead.id}
        to="/news/$newsId"
        params={{ newsId: lead.id }}
        className="group relative isolate flex min-h-[240px] flex-col justify-end overflow-hidden rounded-2xl bg-t-deep text-white animate-in fade-in duration-700 motion-reduce:animate-none transition-shadow hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary sm:col-span-2 lg:row-span-2 lg:min-h-0"
      >
        <FallbackImage
          src={lead.imageUrl}
          fallback={contentFallback("news")}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
        <div className="p-4 sm:p-5">
          <span className="inline-flex rounded-full bg-t-cta px-3 py-1 text-xs font-semibold">
            {index === 0 ? "Latest" : "Highlight"}
          </span>
          <h3 className="mt-2 line-clamp-2 font-display text-lg font-bold leading-snug sm:text-2xl">
            {lead.title}
          </h3>
          {lead.summary && (
            <p className="mt-1.5 line-clamp-2 max-w-2xl text-sm text-white/85">{lead.summary}</p>
          )}
          <p className="mt-3 flex items-center gap-2 text-xs text-white/80">
            <span className="truncate">{lead.source}</span>
            <span aria-hidden>·</span>
            <time dateTime={lead.publishedAt}>{formatNewsDate(lead.publishedAt)}</time>
          </p>
        </div>
      </Link>
      {rest.map((item) => (
        <div key={item.id} className="animate-in fade-in duration-500 motion-reduce:animate-none">
          <ContentCard item={item} kind="news" compact />
        </div>
      ))}
    </div>
  );
}
