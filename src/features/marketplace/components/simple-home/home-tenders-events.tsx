import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock3 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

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

/** How many stories the home page loads, for the topic filter to choose from. */
const HOME_NEWS_LIMIT = 12;
/** Stories shown at once: one large, the list beside it. */
const NEWS_VISIBLE = 6;

/** The latest news stories, under the listings on the home page. */
export function HomeNews() {
  const news = useQuery({
    queryKey: queryKeys.content.newsPreview(HOME_NEWS_LIMIT),
    queryFn: () => fetchPublicNews(HOME_NEWS_LIMIT),
    refetchInterval: 5 * 60_000,
  });

  return (
    <section className="mx-auto mt-10 max-w-6xl px-4 sm:mt-14 sm:px-5" aria-labelledby="home-news">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-t-primary">
            Market news
          </p>
          <h2
            id="home-news"
            className="mt-1 font-display text-2xl font-bold text-t-ink sm:text-3xl"
          >
            Latest from the market
          </h2>
        </div>
        <Link
          to="/news"
          className="group inline-flex items-center gap-1.5 rounded-full border border-t-border px-4 py-2 text-sm font-semibold text-t-ink transition-colors hover:border-t-primary hover:text-t-primary"
        >
          See all news
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
      {news.isPending || news.error || !news.data?.length ? (
        <FeedContents items={news.data} isPending={news.isPending} error={news.error} kind="news" />
      ) : (
        <NewsLayout items={news.data} />
      )}
    </section>
  );
}

/** Rough reading time from the story text, e.g. "3 min read". */
function readingTime(item: NewsItem) {
  const words = `${item.summary ?? ""} ${item.body ?? ""}`.trim().split(/\s+/).filter(Boolean).length;
  if (!item.body) return null;
  return `${Math.max(1, Math.round(words / 200))} min read`;
}

/** Category, date and reading time on one quiet line. */
function NewsMeta({ item, withTime = false }: { item: NewsItem; withTime?: boolean }) {
  const minutes = withTime ? readingTime(item) : null;
  return (
    <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-t-muted">
      {item.category && <span className="font-semibold text-t-primary">{item.category}</span>}
      {item.category && <span aria-hidden>·</span>}
      <time dateTime={item.publishedAt}>{formatNewsDate(item.publishedAt)}</time>
      {minutes && (
        <>
          <span aria-hidden>·</span>
          <span className="inline-flex items-center gap-1">
            <Clock3 className="h-3 w-3" aria-hidden />
            {minutes}
          </span>
        </>
      )}
    </p>
  );
}

/** True on devices with a real hover (mouse, trackpad), not touch screens. */
const canHover = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/**
 * Editorial layout with a topic filter. One story is large on the left; the list
 * on the right shows the others. On a computer, pointing at (or tabbing to) a
 * story in the list previews it in the large spot, and clicking opens it. On
 * phones the large story comes first and tapping any story opens it.
 */
function NewsLayout({ items }: { items: NewsItem[] }) {
  const [topic, setTopic] = useState<string>("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Topics that have stories, most common first.
  const topics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) if (item.category) counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [items]);

  const visible = (topic === "All" ? items : items.filter((item) => item.category === topic)).slice(
    0,
    NEWS_VISIBLE,
  );
  const lead = visible.find((item) => item.id === selectedId) ?? visible[0];
  if (!lead) return null;

  const chooseTopic = (next: string) => {
    setTopic(next);
    setSelectedId(null);
  };

  return (
    <>
      {topics.length > 1 && (
        <div
          role="group"
          aria-label="Filter news by topic"
          className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {[["All", items.length] as const, ...topics].map(([name, count]) => {
            const active = topic === name;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={active}
                onClick={() => chooseTopic(name)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary",
                  active
                    ? "border-t-primary bg-t-primary text-white"
                    : "border-t-border bg-t-surface text-t-ink hover:border-t-primary hover:text-t-primary",
                )}
              >
                {name}
                <span
                  className={cn(
                    "rounded-full px-1.5 text-xs",
                    active ? "bg-white/20 text-white" : "bg-t-soft text-t-muted",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12 lg:gap-8">
        <Link
          key={lead.id}
          to="/news/$newsId"
          params={{ newsId: lead.id }}
          className={cn(
            "group flex flex-col rounded-2xl animate-in fade-in duration-500 motion-reduce:animate-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary",
            visible.length > 1 ? "lg:col-span-7" : "lg:col-span-12",
          )}
        >
          <div className="relative h-[min(28vh,220px)] w-full overflow-hidden rounded-2xl sm:h-[min(32vh,280px)] lg:h-[min(34vh,300px)] bg-gradient-to-br from-t-soft to-t-bg">
            {/* The whole photo, never cropped: a blurred copy fills the space around it. */}
            <FallbackImage
              src={lead.imageUrl}
              fallback={contentFallback("news")}
              alt=""
              aria-hidden
              decoding="async"
              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl"
            />
            <FallbackImage
              src={lead.imageUrl}
              fallback={contentFallback("news")}
              alt=""
              decoding="async"
              className="relative h-full w-full object-contain drop-shadow-md"
            />
            {lead.id === items[0]?.id && (
              <span className="absolute left-3 top-3 rounded-full bg-t-cta px-3 py-1 text-xs font-semibold text-white shadow-sm">
                Latest
              </span>
            )}
          </div>
          <div className="pt-3">
            <NewsMeta item={lead} withTime />
            <h3 className="mt-1.5 line-clamp-2 font-display text-xl font-bold leading-tight text-t-ink transition-colors group-hover:text-t-primary sm:text-2xl">
              {lead.title}
            </h3>
            {lead.titleAm && lead.titleAm.trim() !== lead.title.trim() && (
              <p lang="am" className="mt-1.5 text-base font-semibold text-t-ink/80">
                {lead.titleAm}
              </p>
            )}
            {lead.summary && (
              <p className="mt-2 line-clamp-2 max-w-2xl text-sm leading-relaxed text-t-muted">
                {lead.summary}
              </p>
            )}
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-t-primary px-4 py-2 text-sm font-semibold text-white transition-[filter] group-hover:brightness-110">
              Read the story
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden
              />
            </span>
          </div>
        </Link>

        {visible.length > 1 && (
          <div className="lg:col-span-5">
            
            <ol className="flex flex-col gap-0.5" aria-label="More news">
              {visible.map((item, index) => {
                const active = item.id === lead.id;
                return (
                  <li
                    key={item.id}
                    // Phones show the large story above; don't repeat it in the list.
                    className={cn(active && "max-lg:hidden")}
                  >
                    <Link
                      to="/news/$newsId"
                      params={{ newsId: item.id }}
                      onMouseEnter={() => canHover() && setSelectedId(item.id)}
                      onFocus={() => setSelectedId(item.id)}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "group relative flex items-start gap-3 rounded-xl px-3 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary",
                        active ? "bg-t-soft/70" : "hover:bg-t-soft/40",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "absolute inset-y-3 left-0 w-1 rounded-full transition-colors",
                          active ? "bg-t-primary" : "bg-transparent",
                        )}
                      />
                      <span
                        aria-hidden
                        className={cn(
                          "w-6 shrink-0 font-display text-2xl font-bold leading-none transition-colors",
                          active ? "text-t-primary" : "text-t-primary/30",
                        )}
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <NewsMeta item={item} />
                        <h3
                          className={cn(
                            "mt-1 line-clamp-2 font-semibold leading-snug transition-colors group-hover:text-t-primary",
                            active ? "text-t-primary" : "text-t-ink",
                          )}
                        >
                          {item.title}
                        </h3>
                      </div>
                      <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-t-soft to-t-bg">
                        <FallbackImage
                          src={item.imageUrl}
                          fallback={contentFallback("news")}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>
    </>
  );
}
