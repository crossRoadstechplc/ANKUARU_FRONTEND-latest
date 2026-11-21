import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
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

/** How many stories the home news section shows: one lead story and four headlines. */
const HOME_NEWS_LIMIT = 5;

/**
 * The latest news laid out like a front page: the newest story large on the left
 * (photo, category, date, title and summary) and the next four as a headline list.
 */
export function HomeNews() {
  const news = useQuery({
    queryKey: queryKeys.content.newsPreview(HOME_NEWS_LIMIT),
    queryFn: () => fetchPublicNews(HOME_NEWS_LIMIT),
    refetchInterval: 5 * 60_000,
  });
  const items = news.data?.slice(0, HOME_NEWS_LIMIT) ?? [];
  const [lead, ...rest] = items;

  return (
    <section className="mx-auto mt-12 max-w-6xl px-4 sm:mt-16 sm:px-5" aria-labelledby="home-news">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 id="home-news" className="font-display text-2xl font-semibold text-t-ink sm:text-3xl">
          News
        </h2>
        <Link
          to="/news"
          className="inline-flex items-center gap-0.5 text-sm font-semibold text-t-primary hover:underline"
        >
          See all news
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      {news.isPending || news.error || !lead ? (
        <FeedContents items={news.data} isPending={news.isPending} error={news.error} kind="news" />
      ) : (
        <div
          className={cn(
            "grid gap-5",
            rest.length > 0 && "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]",
          )}
        >
          {/* The lead story. */}
          <Link
            to="/news/$newsId"
            params={{ newsId: lead.id }}
            className="group flex flex-col overflow-hidden rounded-3xl border border-t-border bg-t-surface shadow-[var(--ank-elev)] transition-shadow duration-300 hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
          >
            <div className="relative aspect-[16/9] overflow-hidden bg-t-soft">
              <FallbackImage
                src={lead.imageUrl}
                fallback={contentFallback("news")}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="flex flex-1 flex-col p-5">
              <NewsMeta item={lead} />
              <h3 className="mt-1.5 line-clamp-2 font-display text-xl font-bold leading-snug text-t-ink transition-colors group-hover:text-t-primary sm:text-2xl">
                {lead.title}
              </h3>
              {lead.summary ? (
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-t-muted">
                  {lead.summary}
                </p>
              ) : null}
              <span className="mt-auto inline-flex items-center gap-0.5 pt-4 text-sm font-semibold text-t-primary">
                Read story
                <ChevronRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </span>
            </div>
          </Link>

          {/* The next headlines. */}
          {rest.length > 0 ? (
            <ul
              aria-label="More news"
              className="flex flex-col divide-y divide-t-border rounded-3xl border border-t-border bg-t-surface px-4 shadow-[var(--ank-elev)]"
            >
              {rest.map((item) => (
                <li key={item.id} className="flex-1">
                  <Link
                    to="/news/$newsId"
                    params={{ newsId: item.id }}
                    className="group flex h-full items-center gap-4 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary"
                  >
                    <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-t-soft">
                      <FallbackImage
                        src={item.imageUrl}
                        fallback={contentFallback("news")}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="min-w-0">
                      <NewsMeta item={item} />
                      <h3 className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug text-t-ink transition-colors group-hover:text-t-primary">
                        {item.title}
                      </h3>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </section>
  );
}

/** The story's date: "Nov 20, 2026". */
function NewsMeta({ item }: { item: NewsItem }) {
  return (
    <time dateTime={item.publishedAt} className="block text-xs text-t-muted">
      {formatNewsDate(item.publishedAt)}
    </time>
  );
}
