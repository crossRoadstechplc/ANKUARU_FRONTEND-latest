import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, Clock3, FileText } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import {
  fetchPublicEvents,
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
import { queryKeys } from "@/shared/api/query-keys";

function ContentCard({ item, kind }: { item: NewsItem; kind: "tender" | "event" }) {
  const isTender = kind === "tender";
  const Icon = isTender ? FileText : CalendarDays;

  const card = (
    <>
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-t-soft to-t-bg">
        {item.imageUrl && (
          <img
            src={item.imageUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
          />
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/40 to-transparent" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-t-ink shadow-sm">
          <Icon className="h-3.5 w-3.5 text-t-primary" aria-hidden />
          {isTender ? "Tender" : "Event"}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <h3 className="line-clamp-2 font-display text-lg font-bold leading-snug text-t-ink">
          {item.title}
        </h3>
        <p className="mt-2 line-clamp-3 text-sm text-t-muted">{item.summary}</p>
        <p className="mt-3 truncate text-sm text-t-muted">{item.source}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-t-ink">
            <Clock3 className="h-4 w-4 shrink-0 text-t-primary" aria-hidden />
            <time dateTime={item.publishedAt}>{formatNewsDate(item.publishedAt)}</time>
          </span>
          <span className="rounded-full bg-t-cta px-4 py-1.5 text-xs font-semibold text-white transition-transform group-hover:scale-105">
            View
          </span>
        </div>
      </div>
    </>
  );

  const className =
    "group flex h-full flex-col overflow-hidden rounded-3xl border border-t-border bg-t-surface transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary";

  return isTender ? (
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
  kind: "tender" | "event";
}) {
  const label = kind === "tender" ? "tenders" : "events";
  const heading = kind === "tender" ? "Tenders" : "Events";

  if (isPending) {
    return (
      <p role="status" className="text-sm text-t-muted">
        Loading {label}…
      </p>
    );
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
      <CarouselContent className="-ml-5 py-2">
        {items.map((item) => (
          <CarouselItem
            key={item.id}
            className="basis-[85%] pl-5 sm:basis-[60%] md:basis-[46%] lg:basis-[31.5%]"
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
  });
  const events = useQuery({
    queryKey: queryKeys.content.eventsPreview(HOME_CONTENT_LIMIT),
    queryFn: () => fetchPublicEvents(HOME_CONTENT_LIMIT),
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
              <FileText
                className="mr-2 inline-block h-6 w-6 text-t-primary sm:h-8 sm:w-8"
                aria-hidden
              />
              Tenders
            </h2>
            <p className="mt-1 text-sm text-t-muted">
              Published procurement opportunities across the market.
            </p>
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
              <CalendarDays
                className="mr-2 inline-block h-6 w-6 text-t-primary sm:h-8 sm:w-8"
                aria-hidden
              />
              Events
            </h2>
            <p className="mt-1 text-sm text-t-muted">
              Trade forums, expos and industry events to attend.
            </p>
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
