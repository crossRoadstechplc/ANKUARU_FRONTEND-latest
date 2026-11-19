import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, ChevronRight, Clock3 } from "lucide-react";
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

/** Stories on the home page: one large, four in the list beside it. */
const HOME_NEWS_LIMIT = 5;

/** The latest news stories, under the listings on the home page. */
export function HomeNews() {
  const news = useQuery({
    queryKey: queryKeys.content.newsPreview(HOME_NEWS_LIMIT),
    queryFn: () => fetchPublicNews(HOME_NEWS_LIMIT),
    refetchInterval: 5 * 60_000,
  });

  return (
    <section className="mx-auto mt-10 max-w-6xl px-4 sm:mt-14 sm:px-5" aria-labelledby="home-news">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-t-border pb-5 sm:mb-8">
        <div>
          <h2
            id="home-news"
            className="font-display text-3xl font-bold tracking-tight text-t-ink sm:text-5xl"
          >
            Latest from the market
          </h2>
          <p className="mt-2 text-base text-t-muted">
            Short, fresh updates on prices, harvests and trade.
          </p>
        </div>
        <Link
          to="/news"
          className="group hidden items-center gap-1 text-base font-semibold text-t-primary hover:underline sm:inline-flex"
        >
          See all news
          <ArrowUpRight
            className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden
          />
        </Link>
      </div>
      {news.isPending || news.error || !news.data?.length ? (
        <FeedContents items={news.data} isPending={news.isPending} error={news.error} kind="news" />
      ) : (
        <NewsLayout items={news.data} />
      )}
      {/* A large, easy target to reach every story, on every screen. */}
      <div className="mt-8 text-center">
        <Link
          to="/news"
          className="ank-btn inline-flex min-h-12 items-center gap-2 rounded-full border border-t-border bg-t-surface px-7 text-base font-semibold text-t-ink shadow-sm transition-colors hover:border-t-primary hover:text-t-primary"
        >
          See all news
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** "Today", "Yesterday" or "3 days ago" for the past week; the date after that. */
function friendlyDate(iso: string) {
  const then = new Date(iso);
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((start(new Date()) - start(then)) / DAY_MS);
  if (Number.isNaN(days)) return formatNewsDate(iso);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return formatNewsDate(iso);
}

/** Published within the last day. */
const isFresh = (iso: string) => Date.now() - Date.parse(iso) < DAY_MS;

/** Rough reading time from the story text, e.g. "3 min read". */
function readingTime(item: NewsItem) {
  const words = `${item.summary ?? ""} ${item.body ?? ""}`.trim().split(/\s+/).filter(Boolean).length;
  if (!item.body) return null;
  return `${Math.max(1, Math.round(words / 200))} min read`;
}

/** When it was published (and reading time for the lead story), with a "New" tag for today's. */
function NewsMeta({ item, lead = false }: { item: NewsItem; lead?: boolean }) {
  const minutes = lead ? readingTime(item) : null;
  return (
    <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-t-muted">
      {isFresh(item.publishedAt) && (
        <span className="rounded-full bg-t-cta px-2 py-0.5 text-xs font-bold text-white">New</span>
      )}
      <time dateTime={item.publishedAt} title={formatNewsDate(item.publishedAt)}>
        {friendlyDate(item.publishedAt)}
      </time>
      {minutes && (
        <>
          <span aria-hidden>·</span>
          <span>{minutes}</span>
        </>
      )}
    </p>
  );
}

/**
 * The newest story as a large card, and the next four as an easy-to-scan list.
 * Every story is one large tap target that opens it.
 */
function NewsLayout({ items }: { items: NewsItem[] }) {
  const [lead, ...rest] = items.slice(0, HOME_NEWS_LIMIT);
  if (!lead) return null;

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
      <Link
        to="/news/$newsId"
        params={{ newsId: lead.id }}
        className={cn(
          "group flex flex-col overflow-hidden rounded-2xl border border-t-border bg-t-surface shadow-[var(--ank-elev)] transition-shadow hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary",
          rest.length ? "lg:col-span-7" : "lg:col-span-12",
        )}
      >
        <div className="aspect-[16/9] w-full overflow-hidden bg-gradient-to-br from-t-soft to-t-bg">
          <FallbackImage
            src={lead.imageUrl}
            fallback={contentFallback("news")}
            alt=""
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        </div>
        <div className="flex flex-1 flex-col p-5 sm:p-7">
          <NewsMeta item={lead} lead />
          <h3 className="mt-3 line-clamp-3 font-display text-xl font-bold leading-snug text-t-ink transition-colors group-hover:text-t-primary sm:text-2xl">
            {lead.title}
          </h3>
          {lead.titleAm && lead.titleAm.trim() !== lead.title.trim() && (
            <p lang="am" className="mt-1.5 text-base font-semibold text-t-ink/80">
              {lead.titleAm}
            </p>
          )}
          {lead.summary && (
            <p className="mt-3 line-clamp-3 text-base leading-relaxed text-t-muted">{lead.summary}</p>
          )}
          <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-t-primary px-5 py-2.5 text-base font-semibold text-white transition-[filter] group-hover:brightness-110">
            Read the story
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </div>
      </Link>

      {rest.length > 0 && (
        <div className="lg:col-span-5">
          <h3 className="font-display text-2xl font-bold text-t-ink sm:text-3xl">More news</h3>
          <ol className="mt-4 flex flex-col gap-2" aria-label="More news">
            {rest.map((item) => (
              <li key={item.id}>
                <Link
                  to="/news/$newsId"
                  params={{ newsId: item.id }}
                  className="group flex items-center gap-4 rounded-2xl border border-transparent p-2.5 transition-colors hover:border-t-border hover:bg-t-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary"
                >
                  <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-t-soft to-t-bg sm:h-24 sm:w-32">
                    <FallbackImage
                      src={item.imageUrl}
                      fallback={contentFallback("news")}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <NewsMeta item={item} />
                    <h4 className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-t-ink transition-colors group-hover:text-t-primary sm:text-[17px]">
                      {item.title}
                    </h4>
                  </div>
                  <ChevronRight
                    className="h-5 w-5 shrink-0 text-t-muted transition-transform group-hover:translate-x-0.5 group-hover:text-t-primary"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
