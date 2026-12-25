import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  Clock,
  MapPin,
  Package,
  type LucideIcon,
} from "lucide-react";

import {
  formatNewsDate,
  newsCategoryLabel,
  type NewsItem,
} from "@/features/marketplace/data/news";
import {
  dateTile,
  eventStatus,
  formatContentDate,
  formatEventWhen,
  tenderStatus,
  type ContentStatus,
} from "@/features/marketplace/lib/content-details";
import { contentFallback } from "@/features/marketplace/lib/fallback-images";
import { FallbackImage } from "@/shared/components/ui/fallback-image";
import { googleCalendarUrl } from "@/shared/lib/calendar";
import { locationLabel, mapsLink } from "@/shared/lib/maps";
import { cn } from "@/shared/lib/utils";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";
import { dateFormat } from "@/shared/i18n/translate";

const statusTone: Record<ContentStatus["tone"], string> = {
  open: "bg-emerald-500/10 text-emerald-700",
  soon: "bg-amber-500/15 text-amber-800",
  closed: "bg-t-bg text-t-muted",
};

const statusDot: Record<ContentStatus["tone"], string> = {
  open: "bg-emerald-500",
  soon: "bg-amber-500",
  closed: "bg-t-muted/60",
};

/** Coloured "Open · 12 days left" / "Closed" pill, shared with the detail page. */
export function StatusPill({ status, className }: { status: ContentStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold",
        statusTone[status.tone],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", statusDot[status.tone])} aria-hidden />
      {status.label}
    </span>
  );
}

/** "Tue, 3 Mar · 9:00 AM – 5:00 PM" for one-day events; the full range otherwise. */
function eventTime(startsAt?: string | null, endsAt?: string | null): string {
  if (!startsAt) return "";
  const start = new Date(startsAt);
  const end = endsAt ? new Date(endsAt) : null;
  if (Number.isNaN(start.getTime())) return "";
  const day = dateFormat({ weekday: "short", day: "numeric", month: "short" }, "en");
  const time = dateFormat({ timeStyle: "short" }, "en");
  if (!end || start.toDateString() === end.toDateString()) {
    return `${day.format(start)} · ${time.format(start)}${end ? ` – ${time.format(end)}` : ""}`;
  }
  return formatEventWhen(startsAt, endsAt);
}

export function PublishedContentCard({
  item,
  kind,
  headingLevel: Heading = "h2",
}: {
  item: NewsItem;
  kind: "tender" | "event";
  headingLevel?: "h2" | "h3";
}) {
  const { t } = useLanguage();
  const isTender = kind === "tender";
  const status = isTender ? tenderStatus(item.deadlineAt) : eventStatus(item.startsAt, item.endsAt);
  const closed = status?.tone === "closed";
  const tile = isTender ? null : dateTile(item.startsAt);
  const destination = isTender
    ? { to: "/tenders/$tenderId" as const, params: { tenderId: item.id } }
    : { to: "/events/$eventId" as const, params: { eventId: item.id } };

  const location = item.location?.trim() || "";
  const start = item.startsAt ? new Date(item.startsAt) : null;
  const deadline = item.deadlineAt ? new Date(item.deadlineAt) : null;
  const valid = (date: Date | null): date is Date => date !== null && !Number.isNaN(date.getTime());
  const calendarHref = closed
    ? undefined
    : isTender
      ? valid(deadline)
        ? googleCalendarUrl({
            title: t("content.tenderDeadline", { title: item.title }),
            start: deadline,
            location,
          })
        : undefined
      : valid(start)
        ? googleCalendarUrl({
            title: item.title,
            start,
            end: item.endsAt ? new Date(item.endsAt) : null,
            location,
          })
        : undefined;

  const facts: {
    icon: LucideIcon;
    label: MessageKey;
    value: string;
    href?: string | undefined;
    hint?: string;
  }[] = (
    isTender
      ? [
          {
            icon: CalendarClock,
            label: "cd.closingDate" as const,
            // No closing date: no pill (an empty value is left out below).
            value: formatContentDate(item.deadlineAt)
              ? t("content.closingDate", { date: formatContentDate(item.deadlineAt) })
              : "",
            href: calendarHref,
            hint: t("cd.addDeadline"),
          },
          {
            icon: MapPin,
            label: "cd.location" as const,
            value: location ? locationLabel(location) : "",
            href: location ? mapsLink(location) : undefined,
            hint: t("content.openInMaps"),
          },
          { icon: Package, label: "common.quantity" as const, value: item.quantity ?? "" },
        ]
      : [
          {
            icon: Clock,
            label: "content.when" as const,
            value: eventTime(item.startsAt, item.endsAt),
            href: calendarHref,
            hint: t("content.addToCalendar"),
          },
          {
            icon: MapPin,
            label: "content.where" as const,
            value: location ? locationLabel(location) : "",
            href: location ? mapsLink(location) : undefined,
            hint: t("content.openInMaps"),
          },
        ]
  ).filter((fact) => fact.value);

  // The title link stretches over the whole card; the date and place chips sit
  // above it as their own links (a calendar entry, a map).
  return (
    <article
      className={cn(
        "group relative @container flex h-full flex-col rounded-2xl border border-t-border/70 bg-t-surface p-4 transition-[border-color,box-shadow] duration-200 hover:border-t-primary/40 hover:shadow-md has-[[data-card-link]:focus-visible]:outline-2 has-[[data-card-link]:focus-visible]:outline-offset-4 has-[[data-card-link]:focus-visible]:outline-t-primary sm:p-5",
        closed && "bg-t-surface/70",
      )}
    >
      <div className="flex flex-1 items-start gap-4 @lg:gap-5">
        {/* Events lead with when; tenders with the image or sector icon. */}
        {tile ? (
          <div
            className={cn(
              "flex w-[70px] shrink-0 flex-col items-center overflow-hidden rounded-xl border border-t-border bg-t-surface text-center @lg:w-[88px]",
              closed && "opacity-60",
            )}
            aria-hidden
          >
            <span className="w-full bg-t-primary py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
              {tile.month}
            </span>
            <span className="pt-1 font-display text-2xl font-bold leading-none text-t-ink @lg:text-3xl">
              {tile.day}
            </span>
            <span className="pb-1.5 pt-0.5 text-[11px] font-medium text-t-muted">
              {tile.weekday}
            </span>
          </div>
        ) : (
          <div
            className={cn(
              "flex size-[104px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-t-soft/60 text-t-primary @lg:size-[136px]",
              closed && "opacity-60 grayscale",
            )}
          >
            <FallbackImage
              src={item.imageUrl}
              fallback={contentFallback(kind)}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            {status && <StatusPill status={status} />}
            <span className="text-t-muted">{newsCategoryLabel(item.category)}</span>
            {item.featured && (
              <span className="rounded-full bg-t-soft/70 px-2 py-0.5 text-t-primary">
                {t("cf.featured")}
              </span>
            )}
          </div>

          <Heading
            className={cn(
              "mt-2 line-clamp-2 break-words font-display text-base font-semibold leading-snug tracking-tight transition-colors group-hover:text-t-primary @lg:text-lg",
              closed ? "text-t-ink/70" : "text-t-ink",
            )}
            title={item.title}
          >
            <Link
              {...destination}
              data-card-link
              className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-['']"
            >
              {item.title}
            </Link>
          </Heading>

          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-t-muted">
            <Building2 className="size-3.5 shrink-0" aria-hidden />
            <span className="sr-only">{isTender ? "Issued by" : "Organized by"}</span>
            <span className="truncate" title={item.source}>
              {item.source}
            </span>
          </p>

          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-t-muted">{item.summary}</p>

          {facts.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {facts.map(({ icon: Icon, label, value, href, hint }) => (
                <li key={label} className="min-w-0 max-w-full">
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={hint}
                      className={cn(
                        "relative z-10 inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-lg bg-t-soft/50 px-2.5 py-1 text-xs font-medium text-t-primary underline-offset-2 transition-colors hover:bg-t-primary/10 hover:underline focus-visible:outline-2 focus-visible:outline-t-primary",
                        isTender &&
                          label === "cd.closingDate" &&
                          "rounded-full bg-red-50 font-semibold text-red-600 ring-1 ring-inset ring-red-200 hover:bg-red-100",
                      )}
                    >
                      <Icon className="size-3.5 shrink-0" aria-hidden />
                      <span className="sr-only">{t(label)}: </span>
                      <span className={label === "cd.closingDate" ? "whitespace-normal" : "truncate"}>
                        {value}
                      </span>
                      {hint && <span className="sr-only"> ({hint})</span>}
                    </a>
                  ) : (
                    <span
                      className={cn(
                        "inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-lg bg-t-soft/50 px-2.5 py-1 text-xs font-medium text-t-ink",
                        isTender &&
                          label === "cd.closingDate" &&
                          "rounded-full bg-red-50 font-semibold text-red-600 ring-1 ring-inset ring-red-200",
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-3.5 shrink-0 text-t-primary",
                          isTender && label === "cd.closingDate" && "text-red-600",
                        )}
                        aria-hidden
                      />
                      <span className="sr-only">{t(label)}: </span>
                      <span className={label === "cd.closingDate" ? "whitespace-normal" : "truncate"}>
                        {value}
                      </span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4 border-t border-t-border/50 pt-3">
        <span className="text-xs text-t-muted">
          Posted <time dateTime={item.publishedAt}>{formatNewsDate(item.publishedAt)}</time>
        </span>
        <span
          aria-hidden
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-t-primary/10 px-3.5 py-1.5 text-xs font-semibold text-t-primary transition-colors group-hover:bg-t-primary group-hover:text-white @lg:text-sm"
        >
          View {kind}
          <ArrowRight
            className="size-4 shrink-0 transition-transform motion-safe:group-hover:translate-x-0.5"
            aria-hidden
          />
        </span>
      </div>
    </article>
  );
}
