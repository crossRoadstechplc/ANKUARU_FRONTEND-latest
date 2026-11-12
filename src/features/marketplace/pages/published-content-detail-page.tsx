import { Link } from "@tanstack/react-router";
import {
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  Check,
  ExternalLink,
  FileText,
  Info,
  MapPin,
  MessageCircle,
  Package,
  Share2,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { StatusPill } from "@/features/marketplace/components/published-content-card";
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

type Fact = { icon: LucideIcon; label: string; value: string | null };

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
  const KindIcon = isTender ? FileText : CalendarDays;
  const status = isTender ? tenderStatus(item.deadlineAt) : eventStatus(item.startsAt, item.endsAt);
  const closed = status?.tone === "closed";
  const ask = isTender ? "Contact issuer" : "Contact organizer";
  const paragraphs = (item.body || item.summary)
    .split(/\n\s*\n/)
    .filter((paragraph) => paragraph.trim());

  // Amharic headline first with the English one under it, when both exist.
  const amharic = item.titleAm?.trim() || (AMHARIC.test(item.title) ? item.title : "");
  const english = item.title !== amharic ? item.title : "";
  const headline = amharic || item.title;

  const deadline = validDate(item.deadlineAt);
  const facts: Fact[] = isTender
    ? [
        { icon: Building2, label: "Issuer", value: item.source },
        { icon: MapPin, label: "Location", value: item.location ?? null },
        {
          icon: CalendarClock,
          label: "Deadline",
          value: deadline ? `${dayDate.format(deadline)}, ${shortTime.format(deadline)}` : null,
        },
        ...(item.quantity ? [{ icon: Package, label: "Quantity", value: item.quantity }] : []),
      ]
    : [
        { icon: CalendarDays, label: "Event", value: english || item.title },
        { icon: MapPin, label: "Location", value: item.location ?? null },
        { icon: CalendarDays, label: "Dates", value: eventDates(item) },
      ];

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
    "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-t-primary text-sm font-semibold text-t-primary transition-colors hover:bg-t-primary/5";

  return (
    <MarketplaceShell width="narrow">
      <main id="main-content" className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-5 sm:pt-7">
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
          <header className="border-b border-t-border pb-6">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-t-primary/10 px-2.5 py-1 font-semibold text-t-primary">
                <KindIcon className="h-4 w-4" aria-hidden />
                {label}
              </span>
              <span className="text-t-muted">{item.category}</span>
              {status && <StatusPill status={status} className="text-xs" />}
              {item.featured && (
                <span className="rounded-full bg-t-soft/70 px-2 py-0.5 text-xs font-medium text-t-primary">
                  Featured
                </span>
              )}
            </div>
            <h1
              lang={amharic ? "am" : undefined}
              className="mt-4 max-w-4xl font-display text-2xl font-bold leading-snug text-t-ink sm:text-4xl sm:leading-tight"
            >
              {headline}
            </h1>
            {amharic && english && (
              <p className="mt-2 max-w-4xl text-lg font-semibold text-t-ink/70 sm:text-2xl">
                {english}
              </p>
            )}
            <p className="mt-3 text-sm text-t-muted sm:text-base">
              Published by {item.source} ·{" "}
              <time dateTime={item.publishedAt}>{formatNewsDate(item.publishedAt)}</time>
            </p>
          </header>

          <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0">
              {/* Key facts */}
              <dl className="grid gap-4 border-b border-t-border pb-6 sm:flex sm:flex-wrap sm:gap-0">
                {facts.map(({ icon: Icon, label: factLabel, value }, index) => (
                  <div
                    key={factLabel}
                    className={cn(
                      "flex min-w-0 items-start gap-3 sm:flex-1 sm:px-6",
                      index === 0 ? "sm:pl-0" : "sm:border-l sm:border-t-border",
                    )}
                  >
                    <Icon
                      className="mt-0.5 h-6 w-6 shrink-0 text-t-primary"
                      strokeWidth={1.75}
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <dt className="text-sm font-semibold text-t-ink">{factLabel}</dt>
                      <dd className="mt-0.5 break-words text-sm text-t-muted">{value || ask}</dd>
                    </div>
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

              <div className="mt-6 aspect-[16/7] overflow-hidden rounded-2xl bg-t-soft/60">
                <FallbackImage
                  src={item.imageUrl}
                  fallback={contentFallback(kind)}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>

              <section className="mt-6">
                <h2 className="font-display text-xl font-bold text-t-ink sm:text-2xl">
                  About this {noun}
                </h2>
                <div
                  lang={amharic ? "am" : undefined}
                  className="mt-4 space-y-5 text-base leading-8 text-t-ink/85 sm:text-[17px]"
                >
                  {paragraphs.map((paragraph, index) => (
                    <p key={index} className="whitespace-pre-wrap break-words">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>

              <section id="participation-details" className="mt-8 scroll-mt-24">
                <h2 className="font-display text-xl font-bold text-t-ink sm:text-2xl">
                  {isTender ? "How to apply" : "Participation details"}
                </h2>
                <p className="mt-3 whitespace-pre-wrap break-words text-base leading-7 text-t-muted">
                  {item.contact ||
                    (isTender
                      ? `Contact ${item.source} for the bid documents, submission requirements and deadline.`
                      : `Contact ${item.source} for event dates, venue and participation requirements.`)}
                </p>
                {item.linkUrl && (
                  <a
                    href={item.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 break-all text-sm font-semibold text-t-primary hover:underline"
                  >
                    {isTender ? "Application page" : "Registration page"}
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
                  </a>
                )}
              </section>

              <p className="mt-8 flex items-center gap-3 text-sm text-t-muted">
                <Info className="h-5 w-5 shrink-0" aria-hidden />
                {label} information is provided by {item.source}.
              </p>
            </div>

            {/* Action sidebar */}
            <aside className="lg:sticky lg:top-24">
              <section className="rounded-2xl border border-t-border bg-t-surface p-6 shadow-sm">
                <h2 className="font-display text-xl font-bold text-t-ink">
                  {isTender ? "Interested in this tender?" : "Interested in attending?"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-t-muted">
                  {isTender
                    ? `Get the bid documents and application details from ${item.source}.`
                    : `Get participation and registration details from ${item.source}.`}
                </p>
                {item.linkUrl && !closed ? (
                  <a
                    href={item.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-t-primary px-5 text-base font-semibold text-white transition hover:brightness-110"
                  >
                    {isTender ? "Apply now" : "Register now"}
                    <ExternalLink className="h-5 w-5" aria-hidden />
                  </a>
                ) : (
                  <a
                    href="#participation-details"
                    className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-t-primary px-5 text-base font-semibold text-white transition hover:brightness-110"
                  >
                    <MessageCircle className="h-5 w-5" aria-hidden />
                    Contact {item.source}
                  </a>
                )}
                <p className="mt-3 text-sm text-t-muted">
                  {isTender
                    ? "Ask about requirements, quantities and the deadline."
                    : "Ask about dates, venue and registration."}
                </p>

                <div className="mt-5 border-t border-t-border pt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-t-muted">
                    {label} contact
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-t-primary/10 text-t-primary">
                      <Building2 className="size-7" strokeWidth={1.5} aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="break-words font-semibold text-t-ink">{item.source}</p>
                      <p className="text-sm text-t-muted">{label} information</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-2">
                  {!isTender && !closed && item.startsAt && (
                    <button
                      type="button"
                      onClick={() => downloadCalendarFile(item)}
                      className={outlineButton}
                    >
                      <CalendarPlus className="h-4 w-4" aria-hidden />
                      Add to calendar
                    </button>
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
