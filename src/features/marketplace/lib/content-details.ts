import { dateFormat, translate } from "@/shared/i18n/translate";

/** Formatting for the structured details on tenders and events. */

type Details = {
  location?: string | null;
  quantity?: string | null;
  deadlineAt?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  contact?: string | null;
  linkUrl?: string | null;
};

const dateTime = dateFormat({ dateStyle: "medium", timeStyle: "short" }, "en-US");
const dateOnly = dateFormat({ dateStyle: "medium" }, "en-US");

export function formatContentDate(value: string | null | undefined, withTime = true): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : (withTime ? dateTime : dateOnly).format(date);
}

/** "Mar 3, 2027, 9:00 AM – Mar 5, 2027, 5:00 PM", or just the start. */
export function formatEventWhen(startsAt?: string | null, endsAt?: string | null): string {
  const start = formatContentDate(startsAt);
  const end = formatContentDate(endsAt);
  return start && end ? `${start} – ${end}` : start;
}

export function isPast(value: string | null | undefined): boolean {
  return Boolean(value) && new Date(value as string).getTime() < Date.now();
}

/** Labelled detail rows for a tender or event, skipping empty values. */
export function contentDetailRows(
  item: Details,
  kind: "tender" | "event",
): { label: string; value: string }[] {
  const rows =
    kind === "tender"
      ? [
          { label: translate("content.deadline"), value: formatContentDate(item.deadlineAt) },
          { label: translate("content.regionDelivery"), value: item.location ?? "" },
          { label: translate("common.quantity"), value: item.quantity ?? "" },
          { label: translate("content.howToApply"), value: item.contact ?? "" },
        ]
      : [
          { label: translate("content.when"), value: formatEventWhen(item.startsAt, item.endsAt) },
          { label: translate("content.where"), value: item.location ?? "" },
          { label: translate("content.registration"), value: item.contact ?? "" },
        ];
  return rows.filter((row) => row.value.trim());
}

/** `datetime-local` input value → ISO string (null when empty). */
export function localInputToIso(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Current local time in `datetime-local` format, for the input's `min`. */
export function nowLocalInput(): string {
  const now = new Date();
  now.setSeconds(0, 0);
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export type ContentStatus = {
  label: string;
  tone: "open" | "soon" | "closed";
};

const DAY = 86_400_000;

function daysUntil(time: number, now: number): number {
  return Math.ceil((time - now) / DAY);
}

/** "Open · 12 days left", "Closing soon · 2 days left", "Closed". */
export function tenderStatus(
  deadlineAt: string | null | undefined,
  now = Date.now(),
): ContentStatus | null {
  if (!deadlineAt) return null;
  const deadline = new Date(deadlineAt).getTime();
  if (Number.isNaN(deadline)) return null;
  if (deadline <= now) return { label: translate("content.status.closed"), tone: "closed" };
  const days = daysUntil(deadline, now);
  if (deadline - now < DAY) return { label: translate("content.status.closesToday"), tone: "soon" };
  if (days <= 7) {
    return { label: translate("content.status.closingSoon", { days }), tone: "soon" };
  }
  return { label: translate("content.status.open", { days }), tone: "open" };
}

/** "In 5 days", "Tomorrow", "Today", "Happening now", "Ended". */
export function eventStatus(
  startsAt: string | null | undefined,
  endsAt: string | null | undefined,
  now = Date.now(),
): ContentStatus | null {
  if (!startsAt) return null;
  const start = new Date(startsAt).getTime();
  if (Number.isNaN(start)) return null;
  // Without an end time, treat the event as running for the rest of its start day.
  const endOfStartDay = new Date(start).setHours(23, 59, 59, 999);
  const end = endsAt ? new Date(endsAt).getTime() : endOfStartDay;
  if (end < now) return { label: translate("content.status.ended"), tone: "closed" };
  if (start <= now) return { label: translate("content.status.happeningNow"), tone: "soon" };
  const today = new Date(now).setHours(0, 0, 0, 0);
  const startDay = new Date(start).setHours(0, 0, 0, 0);
  const days = Math.round((startDay - today) / DAY);
  if (days === 0) return { label: translate("common.today"), tone: "soon" };
  if (days === 1) return { label: translate("content.status.tomorrow"), tone: "soon" };
  return { label: translate("content.status.inDays", { days }), tone: "open" };
}

const tileMonth = dateFormat({ month: "short" }, "en-US");
const tileDay = dateFormat({ day: "numeric" }, "en-US");
const tileWeekday = dateFormat({ weekday: "short" }, "en-US");
const tileTime = dateFormat({ timeStyle: "short" }, "en-US");

/** Parts for a calendar-style date tile. */
export function dateTile(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return {
    month: tileMonth.format(date),
    day: tileDay.format(date),
    weekday: tileWeekday.format(date),
    time: tileTime.format(date),
  };
}
