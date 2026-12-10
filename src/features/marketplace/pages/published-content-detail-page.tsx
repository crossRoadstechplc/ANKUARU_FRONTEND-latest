import { Link } from "@tanstack/react-router";
import {
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  Check,
  ExternalLink,
  Info,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Share2,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import {
  ContentDescription,
  ContentLinkCard,
} from "@/features/marketplace/components/content-description";
import { collectContentLinks, contentText } from "@/features/marketplace/lib/content-links";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import type { NewsItem } from "@/features/marketplace/data/news";
import { formatNewsDate } from "@/features/marketplace/data/news";
import {
  eventStatus,
  formatContentDate,
  tenderStatus,
} from "@/features/marketplace/lib/content-details";
import { contentFallback } from "@/features/marketplace/lib/fallback-images";
import { FallbackImage } from "@/shared/components/ui/fallback-image";
import { googleCalendarUrl } from "@/shared/lib/calendar";
import { locationLabel, mapsDirectionsUrl, mapsEmbedUrl, mapsLink } from "@/shared/lib/maps";
import { cn } from "@/shared/lib/utils";

const AMHARIC = /[\u1200-\u137F]/;
const dayDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const shortTime = new Intl.DateTimeFormat("en", { timeStyle: "short" });

function validDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "3 Mar 2027, 9:00 AM – 5:00 PM", or "3 Mar – 5 Mar 2027" across days. */
function eventDates(item: NewsItem): string | null {
  const start = validDate(item.startsAt);
  if (!start) return null;
  const end = validDate(item.endsAt);
  if (!end) return `${dayDate.format(start)}, ${shortTime.format(start)}`;
  if (start.toDateString() === end.toDateString()) {
    return `${dayDate.format(start)}, ${shortTime.format(start)} – ${shortTime.format(end)}`;
  }
  return `${dayDate.format(start)} – ${dayDate.format(end)}`;
}

type Fact = {
  icon: LucideIcon;
  label: string;
  value: string | null;
  /** Makes the value a link (a map, a calendar entry). */
  href?: string | null;
  hint?: string;
};

/** Downloads an .ics file so the reader can add the event to their calendar. */
function downloadCalendarFile(item: NewsItem) {
  const start = validDate(item.startsAt);
  if (!start) return;
  const end = validDate(item.endsAt) ?? new Date(start.getTime() + 60 * 60 * 1000);
  const stamp = (date: Date) =>
    date
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const escape = (text: string) =>
    text
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/[,;]/g, (match) => `\\${match}`);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Marketplace//Events//EN",
    "BEGIN:VEVENT",
    `UID:${item.id}@marketplace`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(item.title)}`,
    `DESCRIPTION:${escape(`${item.summary}\n\n${window.location.href}`)}`,
    ...(item.location ? [`LOCATION:${escape(item.location)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const url = URL.createObjectURL(
    new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${
    item.title
      .replace(/[^\w\s-]/g, "")
      .trim()
      .slice(0, 60) || "event"
  }.ics`;
  link.click();
  URL.revokeObjectURL(url);
}

export function PublishedContentDetailPage({
  item,
  kind,
}: {
  item: NewsItem;
  kind: "tender" | "event";
}) {
  const isTender = kind === "tender";
  const label = isTender ? "Tender" : "Event";
  const noun = label.toLowerCase();
  const listPath = isTender ? "/tenders" : "/events";
  const status = isTender ? tenderStatus(item.deadlineAt) : eventStatus(item.startsAt, item.endsAt);
  const closed = status?.tone === "closed";
  const contentLinks = collectContentLinks(item.linkUrl, item.body || item.summary, item.contact);
  const overviewText = contentText(item.body || item.summary);
  const contactText = contentText(item.contact);
  const webActionLabel = closed ? "View details" : isTender ? "Apply now" : "Register now";
  const ask = isTender ? "Contact issuer" : "Contact organizer";

  // Amharic headline first with the English one under it, when both exist.
  const amharic = item.titleAm?.trim() || (AMHARIC.test(item.title) ? item.title : "");
  const english = item.title !== amharic ? item.title : "";
  const headline = amharic || item.title;

  const deadline = validDate(item.deadlineAt);
  const location = item.location?.trim() || null;
  const locationFact: Fact = {
    icon: MapPin,
    label: isTender ? "Location" : "Venue",
    value: location ? locationLabel(location) : null,
    href: location ? mapsLink(location) : null,
    hint: "Open in Google Maps",
  };
  const calendarUrl = isTender
    ? deadline
      ? googleCalendarUrl({
          title: `Tender deadline: ${item.title}`,
          start: deadline,
          details: `${item.summary}\n\n${typeof window === "undefined" ? "" : window.location.href}`,
          location,
        })
      : null
    : validDate(item.startsAt)
      ? googleCalendarUrl({
          title: item.title,
          start: validDate(item.startsAt)!,
          end: validDate(item.endsAt),
          details: `${item.summary}\n\n${typeof window === "undefined" ? "" : window.location.href}`,
          location,
        })
      : null;
  const facts: Fact[] = isTender
    ? [
        { icon: Building2, label: "Issuer", value: item.source },
        locationFact,
        {
          icon: CalendarClock,
          label: "Closing date",
          value: deadline
            ? `${dayDate.format(deadline)}, ${shortTime.format(deadline)}`
            : "Not specified",
          href: closed ? null : calendarUrl,
          hint: "Add the deadline to Google Calendar",
        },
        ...(item.quantity ? [{ icon: Package, label: "Quantity", value: item.quantity }] : []),
      ]
    : [
        { icon: Building2, label: "Organizer", value: item.source },
        locationFact,
        {
          icon: CalendarDays,
          label: "Date & time",
          value: eventDates(item) || "To be announced",
          href: closed ? null : calendarUrl,
          hint: "Add to Google Calendar",
        },
      ];
  const mapUrl = location ? mapsEmbedUrl(location) : null;

  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: headline, text: item.summary, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Share sheet dismissed or clipboard blocked; nothing to do.
    }
  };

  const outlineButton =
    "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-t-border px-3 text-sm font-medium text-t-ink transition-colors hover:border-t-primary/40 hover:bg-t-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary";

  return (
    <MarketplaceShell breadcrumbs={false}>
      <main id="main-content" className="page-container pb-16 pt-5 sm:pt-7">
        <nav aria-label="Breadcrumb" className="text-sm text-t-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link to="/" className="hover:text-t-primary">
                Home
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link to={listPath} className="hover:text-t-primary">
                {label}s
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-t-ink/80">
              {label} details
            </li>
          </ol>
        </nav>

        <article className="mt-6">
          <header className="border-b border-t-border pb-6 sm:pb-8">
            <h1
              lang={amharic ? "am" : undefined}
              className="max-w-4xl break-words font-display text-[22px] font-semibold leading-[1.5] text-t-ink sm:text-[30px] sm:leading-[1.4]"
            >
              {headline}
            </h1>
            {amharic && english && (
              <p className="mt-3 max-w-3xl text-base leading-relaxed text-t-muted sm:text-lg">
                {english}
              </p>
            )}
            <p className="mt-4 text-sm leading-6 text-t-muted">
              Published by {item.source} ·{" "}
              <time dateTime={item.publishedAt}>{formatNewsDate(item.publishedAt)}</time>
            </p>
            <nav aria-label="On this page" className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {[
                ...(overviewText ? [["#overview", "Overview"]] : []),
                ...(contactText
                  ? [["#participation-details", isTender ? "How to apply" : "Registration"]]
                  : []),
                ...(contentLinks.length ? [[`#${noun}-links`, "Documents & links"]] : []),
                ...(location ? [["#location", isTender ? "Location" : "Venue & map"]] : []),
              ].map(([href, text]) => (
                <a
                  key={href}
                  href={href}
                  className="py-1 text-t-muted underline-offset-4 hover:text-t-primary hover:underline focus-visible:outline-2 focus-visible:outline-t-primary"
                >
                  {text}
                </a>
              ))}
            </nav>
          </header>

          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
            <div className="min-w-0 lg:col-start-1 lg:row-start-1">
              {/* Key facts */}
              <dl className="space-y-2 text-sm leading-6">
                {facts
                  .filter((fact) => fact.value)
                  .map(({ label: factLabel, value, href, hint }) => (
                    <div key={factLabel} className="flex flex-wrap items-baseline gap-x-2">
                      <dt className="text-t-muted">
                        {factLabel}
                        <span aria-hidden>:</span>
                      </dt>
                      <dd
                        className={cn(
                          "min-w-0 break-words text-t-ink",
                          factLabel === "Closing date" && "text-red-600",
                        )}
                      >
                        {value && href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={hint}
                            className="inline-flex items-start gap-1 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-t-primary"
                          >
                            {value}
                            <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                            {hint && <span className="sr-only"> ({hint})</span>}
                          </a>
                        ) : (
                          value
                        )}
                      </dd>
                    </div>
                  ))}
              </dl>

              {closed && (
                <p
                  role="note"
                  className="mt-6 flex items-start gap-2 rounded-xl bg-t-bg px-4 py-3 text-sm text-t-muted"
                >
                  <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  {isTender
                    ? `This tender closed on ${formatContentDate(item.deadlineAt)}. Applications are no longer accepted.`
                    : "This event has ended."}
                </p>
              )}

              {item.imageUrl && (
                <div className="mt-6 overflow-hidden rounded-2xl border border-t-border bg-t-soft/40">
                  <FallbackImage
                    src={item.imageUrl}
                    fallback={contentFallback(kind)}
                    alt=""
                    className="max-h-[360px] w-full object-contain"
                  />
                </div>
              )}

              {overviewText && (
                <section id="overview" className="mt-8 scroll-mt-24">
                  <h2 className="text-lg font-semibold text-t-ink sm:text-xl">About this {noun}</h2>
                  <div
                    lang={amharic ? "am" : undefined}
                    className="mt-4 max-w-prose space-y-4 text-[15px] leading-7 text-t-ink/85 sm:text-base"
                  >
                    <ContentDescription text={overviewText} webActionLabel={webActionLabel} />
                  </div>
                </section>
              )}

              {contactText && (
                <section
                  id="participation-details"
                  className="mt-8 scroll-mt-24 rounded-2xl border border-t-border bg-t-surface p-5 sm:p-6"
                >
                  <h2 className="text-lg font-semibold text-t-ink sm:text-xl">
                    {isTender ? "How to apply" : "Registration & participation"}
                  </h2>
                  <div className="mt-3 break-words text-[15px] leading-7 text-t-muted sm:text-base">
                    <ContentDescription text={contactText} webActionLabel={webActionLabel} />
                  </div>
                </section>
              )}

              {location && (
                <section
                  id="location"
                  className="mt-8 scroll-mt-24"
                  aria-labelledby="location-heading"
                >
                  <h2 id="location-heading" className="text-lg font-semibold text-t-ink sm:text-xl">
                    {isTender ? "Location" : "Venue and map"}
                  </h2>
                  <p className="mt-2 flex items-start gap-2 text-base text-t-muted">
                    <MapPin className="mt-1 h-4 w-4 shrink-0 text-t-primary" aria-hidden />
                    {locationLabel(location)}
                  </p>
                  {mapUrl && (
                    <iframe
                      title={`Map: ${locationLabel(location)}`}
                      src={mapUrl}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="mt-4 h-60 w-full rounded-2xl border border-t-border sm:h-72"
                    />
                  )}
                  <div className="mt-4 flex flex-wrap gap-3">
                    <a
                      href={mapsLink(location)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center gap-2 rounded-full border border-t-primary px-4 text-sm font-semibold text-t-primary transition-colors hover:bg-t-primary/5"
                    >
                      <MapPin className="h-4 w-4" aria-hidden />
                      Open in Google Maps
                    </a>
                    <a
                      href={mapsDirectionsUrl(location)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center gap-2 rounded-full border border-t-border px-4 text-sm font-semibold text-t-ink transition-colors hover:border-t-primary hover:text-t-primary"
                    >
                      <Navigation className="h-4 w-4" aria-hidden />
                      Get directions
                    </a>
                  </div>
                </section>
              )}
            </div>

            {/* Action sidebar */}
            <aside className="min-w-0 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1">
              <section className="rounded-2xl border border-t-border bg-t-surface p-5 shadow-sm sm:p-6">
                <h2 className="text-lg font-semibold text-t-ink">
                  {isTender ? "Tender actions" : "Event actions"}
                </h2>
                {contentLinks.length === 0 && contactText && (
                  <a
                    href="#participation-details"
                    className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-t-primary px-4 text-sm font-semibold text-white transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary"
                  >
                    <MessageCircle className="h-5 w-5" aria-hidden />
                    {ask}
                  </a>
                )}
                {contentLinks.length > 0 && (
                  <section
                    id={`${noun}-links`}
                    className="mt-5 scroll-mt-24 border-t border-t-border pt-5"
                  >
                    <h3 className="mb-3 text-sm font-semibold text-t-ink">Documents & links</h3>
                    <div className="space-y-2">
                      {contentLinks.map((link) => (
                        <ContentLinkCard
                          key={link.href}
                          link={link}
                          webActionLabel={webActionLabel}
                        />
                      ))}
                    </div>
                  </section>
                )}

                <div className="mt-5 border-t border-t-border pt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-t-muted">
                    {label} contact
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-t-primary/10 text-t-primary">
                      <Building2 className="size-5" strokeWidth={1.5} aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold leading-6 text-t-ink">
                        {item.source}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-2">
                  {!closed && calendarUrl && (
                    <a
                      href={calendarUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={outlineButton}
                    >
                      <CalendarPlus className="h-4 w-4" aria-hidden />
                      {isTender ? "Remind me of the deadline" : "Add to Google Calendar"}
                    </a>
                  )}
                  {!isTender && !closed && item.startsAt && (
                    <button
                      type="button"
                      onClick={() => downloadCalendarFile(item)}
                      className={outlineButton}
                    >
                      <CalendarDays className="h-4 w-4" aria-hidden />
                      Download calendar file (.ics)
                    </button>
                  )}
                  {location && (
                    <a href="#location" className={outlineButton}>
                      <MapPin className="h-4 w-4" aria-hidden />
                      {isTender ? "See location" : "See venue on map"}
                    </a>
                  )}
                  <button type="button" onClick={() => void share()} className={outlineButton}>
                    {copied ? (
                      <Check className="h-4 w-4" aria-hidden />
                    ) : (
                      <Share2 className="h-4 w-4" aria-hidden />
                    )}
                    <span aria-live="polite">{copied ? "Link copied" : `Share ${noun}`}</span>
                  </button>
                </div>
              </section>

              <dl className="mt-5 space-y-1 px-2 text-sm text-t-muted">
                <div className="flex gap-1.5">
                  <dt>Sector:</dt>
                  <dd>{item.category}</dd>
                </div>
                <div className="flex gap-1.5">
                  <dt>Published:</dt>
                  <dd>{formatNewsDate(item.publishedAt)}</dd>
                </div>
              </dl>
            </aside>
          </div>
        </article>
      </main>
    </MarketplaceShell>
  );
}
