import { Link } from "@tanstack/react-router";
import { CalendarClock, ChevronRight, MapPin } from "lucide-react";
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
import { useLanguage } from "@/shared/i18n/use-language";
import { googleCalendarUrl } from "@/shared/lib/calendar";
import { locationLabel, mapsLink } from "@/shared/lib/maps";
import { cn } from "@/shared/lib/utils";
import { formatContentDate, formatEventWhen } from "@/features/marketplace/lib/content-details";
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
          "relative overflow-hidden bg-t-soft",
          compact ? "aspect-[16/10]" : "aspect-[4/3]",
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
          {kind === "news" ? (
            item.title
          ) : (
            // Stretched over the whole card, so the date and place chips can be links too.
            <Link
              {...(kind === "tender"
                ? { to: "/tenders/$tenderId" as const, params: { tenderId: item.id } }
                : { to: "/events/$eventId" as const, params: { eventId: item.id } })}
              data-card-link
              className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-['']"
            >
              {item.title}
            </Link>
          )}
        </h3>
        {kind !== "news" && <CardFacts item={item} kind={kind} />}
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
  return (
    <article
      className={cn(
        className,
        "relative has-[[data-card-link]:focus-visible]:outline-2 has-[[data-card-link]:focus-visible]:outline-offset-4 has-[[data-card-link]:focus-visible]:outline-t-primary",
      )}
    >
      {card}
    </article>
  );
}

/** The event's dates or the tender's deadline (to the calendar) and its place (to the map). */
function CardFacts({ item, kind }: { item: NewsItem; kind: "tender" | "event" }) {
  const { t } = useLanguage();
  const location = item.location?.trim() || "";
  const when = kind === "tender" ? item.deadlineAt : item.startsAt;
  const date = when ? new Date(when) : null;
  const upcoming = date !== null && !Number.isNaN(date.getTime()) && date.getTime() > Date.now();
  const label =
    kind === "tender"
      ? // No closing date: no pill.
        formatContentDate(item.deadlineAt)
        ? t("content.closingDate", { date: formatContentDate(item.deadlineAt) })
        : ""
      : item.startsAt
        ? formatEventWhen(item.startsAt, item.endsAt)
        : "";
  const calendar =
    upcoming && date
      ? googleCalendarUrl({
          title:
            kind === "tender" ? t("content.tenderDeadline", { title: item.title }) : item.title,
          start: date,
          end: kind === "event" && item.endsAt ? new Date(item.endsAt) : null,
          location,
        })
      : null;
  const chip =
    "relative z-10 inline-flex min-w-0 max-w-full items-center gap-1 text-xs font-medium text-t-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-t-primary";
  if (!label && !location) return null;
  return (
    <ul className="mt-2 flex flex-col gap-1">
      {label && (
        <li className="min-w-0">
          {calendar ? (
            <a
              href={calendar}
              target="_blank"
              rel="noopener noreferrer"
              title={t("content.addToCalendar")}
              className={cn(
                chip,
                kind === "tender" &&
                  "rounded-full bg-red-50 px-2.5 py-1 font-semibold text-red-600 ring-1 ring-inset ring-red-200 hover:bg-red-100",
              )}
            >
              <CalendarClock className="size-3.5 shrink-0" aria-hidden />
              <span className={kind === "tender" ? "whitespace-normal" : "truncate"}>{label}</span>
            </a>
          ) : (
            <span
              className={cn(
                "inline-flex min-w-0 max-w-full items-center gap-1 text-xs text-t-muted",
                kind === "tender" &&
                  "rounded-full bg-red-50 px-2.5 py-1 font-semibold text-red-600 ring-1 ring-inset ring-red-200",
              )}
            >
              <CalendarClock className="size-3.5 shrink-0" aria-hidden />
              <span className={kind === "tender" ? "whitespace-normal" : "truncate"}>{label}</span>
            </span>
          )}
        </li>
      )}
      {location && (
        <li className="min-w-0">
          <a
            href={mapsLink(location)}
            target="_blank"
            rel="noopener noreferrer"
            title={t("content.openInMaps")}
            className={chip}
          >
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{locationLabel(location)}</span>
          </a>
        </li>
      )}
    </ul>
  );
}

/** What a home feed says while loading, on failure, when empty, and as its label. */
const FEED_COPY = {
  tender: {
    loading: "content.loadingTenders",
    failed: "content.tendersFailed",
    empty: "content.noTenders",
    label: "content.publishedTenders",
  },
  event: {
    loading: "content.loadingEvents",
    failed: "content.eventsFailed",
    empty: "content.noEvents",
    label: "content.publishedEvents",
  },
  news: {
    loading: "content.loadingNews",
    failed: "content.newsFailed",
    empty: "content.noNews",
    label: "content.publishedNews",
  },
} as const;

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
  const { t } = useLanguage();
  const copy = FEED_COPY[kind];

  if (isPending) {
    return <ContentFeedSkeleton label={t(copy.loading)} carousel />;
  }
  if (error) {
    return (
      <p role="alert" className="text-sm text-t-muted">
        {t(copy.failed)}
      </p>
    );
  }
  if (!items?.length) {
    return <p className="text-sm text-t-muted">{t(copy.empty)}</p>;
  }

  return (
    <Carousel
      opts={{ align: "start", containScroll: "trimSnaps", dragFree: true }}
      aria-label={t(copy.label)}
      className="cursor-grab touch-pan-y active:cursor-grabbing"
    >
      <CarouselContent className="-ml-4 py-3">
        {items.map((item) => (
          <CarouselItem
            key={item.id}
            className="basis-[85%] pl-4 sm:basis-[60%] md:basis-[33.3%] lg:basis-1/4"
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
  const { t } = useLanguage();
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
      <section className="page-container mt-12 sm:mt-16" aria-labelledby="home-tenders">
        <h2
          id="home-tenders"
          className="mb-4 font-display text-2xl font-semibold text-t-ink sm:text-3xl"
        >
          {t("nav.tenders")}
        </h2>
        <FeedContents
          items={tenders.data}
          isPending={tenders.isPending}
          error={tenders.error}
          kind="tender"
        />
        <SeeAllLink to="/tenders" />
      </section>

      <section className="page-container mt-12 sm:mt-16" aria-labelledby="home-events">
        <h2
          id="home-events"
          className="mb-4 font-display text-2xl font-semibold text-t-ink sm:text-3xl"
        >
          {t("nav.events")}
        </h2>
        <FeedContents
          items={events.data}
          isPending={events.isPending}
          error={events.error}
          kind="event"
        />
        <SeeAllLink to="/events" />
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
  const { t } = useLanguage();
  const news = useQuery({
    queryKey: queryKeys.content.newsPreview(HOME_NEWS_LIMIT),
    queryFn: () => fetchPublicNews(HOME_NEWS_LIMIT),
    refetchInterval: 5 * 60_000,
  });
  const items = news.data?.slice(0, HOME_NEWS_LIMIT) ?? [];
  const [lead, ...rest] = items;

  return (
    <section className="page-container mt-12 sm:mt-16" aria-labelledby="home-news">
      <h2
        id="home-news"
        className="mb-4 font-display text-2xl font-semibold text-t-ink sm:text-3xl"
      >
        {t("nav.news")}
      </h2>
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
                {t("home.readStory")}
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
              aria-label={t("home.moreNews")}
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
      <SeeAllLink to="/news" label={t("home.seeAllNews")} />
    </section>
  );
}

/** The centred "See all" link under a home section, matching the listings section. */
function SeeAllLink({ to, label }: { to: "/news" | "/tenders" | "/events"; label?: string }) {
  const { t } = useLanguage();
  return (
    <div className="mt-6 text-center">
      <Link
        to={to}
        className="inline-flex items-center gap-0.5 text-sm font-medium capitalize text-t-muted transition-colors hover:text-t-primary"
      >
        {label ?? t("home.seeAll")}
        <ChevronRight className="h-4 w-4" aria-hidden />
      </Link>
    </div>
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
