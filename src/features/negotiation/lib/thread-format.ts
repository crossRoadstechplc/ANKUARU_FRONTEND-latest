import type { Vars } from "@/shared/i18n/core";
import { dateFormat } from "@/shared/i18n/translate";
import type { MessageKey } from "@/shared/i18n/use-language";

type T = (key: MessageKey, vars?: Vars) => string;

const ZONE = "Africa/Addis_Ababa";
const dayKey = dateFormat(
  { year: "numeric", month: "2-digit", day: "2-digit", timeZone: ZONE },
  "en-CA",
);
const time = dateFormat({ hour: "2-digit", minute: "2-digit", timeZone: ZONE });
const shortDate = dateFormat({ day: "numeric", month: "short", timeZone: ZONE });
const fullDay = dateFormat({
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: ZONE,
});

/** Addis Ababa calendar day of a time, for grouping and "today" checks. */
export function addisDay(iso: string) {
  return dayKey.formatIn("en", new Date(iso));
}

/** A list time: the hour today, the date otherwise. */
export function formatEntryTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return addisDay(iso) === addisDay(new Date().toISOString())
    ? time.format(date)
    : shortDate.format(date);
}

export function formatClock(iso: string) {
  return time.format(new Date(iso));
}

export function formatDayHeading(iso: string) {
  return fullDay.format(new Date(iso));
}

const dayInYear = dateFormat({ weekday: "short", day: "numeric", month: "short", timeZone: ZONE });

/** A short divider between days: "Today", "Yesterday", else the date (with the year if not this one). */
export function formatDayDivider(iso: string, t: T) {
  const day = addisDay(iso);
  const now = Date.now();
  if (day === addisDay(new Date(now).toISOString())) return t("msg.today");
  if (day === addisDay(new Date(now - 86_400_000).toISOString())) return t("msg.yesterday");
  return day.slice(0, 4) === addisDay(new Date(now).toISOString()).slice(0, 4)
    ? dayInYear.format(new Date(iso))
    : formatDayHeading(iso);
}

/** Entries a person did not write: notes about what happened, shown as a grey line. */
export function isSystemEntry(entry: { kind: string }) {
  return !["text", "quotation", "offer", "counter_offer", "order", "attachment"].includes(
    entry.kind,
  );
}

/** System notes are written by the server in English; the known ones are shown translated. */
const SYSTEM_TEXT: Record<string, MessageKey> = {
  "The seller withdrew their quotation.": "msg.sys.withdrawn",
  "The buyer shortlisted this quotation.": "msg.sys.shortlisted",
  "The buyer declined this quotation.": "msg.sys.declined",
  "The offer was declined.": "msg.sys.offerDeclined",
  "The offer was withdrawn.": "msg.sys.offerWithdrawn",
  "The offer expired.": "msg.sys.offerExpired",
  "Contact details are now shared in this conversation.": "msg.sys.contactShared",
  "This listing has been fulfilled.": "msg.sys.fulfilled",
  "The buyer closed this request.": "msg.sys.requestClosed",
  "The seller is preparing the order.": "msg.sys.orderPreparing",
  "The quotation expired.": "msg.sys.quotationExpired",
  "This listing is no longer open.": "msg.sys.listingEnded",
  "The order is ready for dispatch.": "msg.sys.orderReady",
  "The order has been dispatched.": "msg.sys.orderDispatched",
  "The buyer confirmed delivery.": "msg.sys.orderDelivered",
  "The buyer marked the order complete.": "msg.sys.orderCompleted",
};

/** Notes that end with the reason the trader gave. */
const WITH_REASON: [string, MessageKey][] = [
  ["The offer was declined. Reason: ", "msg.sys.offerDeclinedReason"],
  ["The offer was withdrawn. Reason: ", "msg.sys.offerWithdrawnReason"],
  ["The order was cancelled. Reason: ", "msg.sys.orderCancelledReason"],
];

export function systemText(body: string | null, t: T) {
  if (!body) return t("msg.sys.update");
  const key = SYSTEM_TEXT[body];
  if (key) return t(key);
  for (const [prefix, reasonKey] of WITH_REASON) {
    if (body.startsWith(prefix)) return t(reasonKey, { reason: body.slice(prefix.length) });
  }
  return body;
}

/** One line describing an entry, for the conversation list. */
export function entryPreview(entry: { kind: string; body: string | null }, t: T) {
  switch (entry.kind) {
    case "text":
      return entry.body ?? "";
    case "quotation":
      return t("msg.preview.quotation");
    case "offer":
    case "counter_offer":
      return t("msg.preview.offer");
    case "order":
      return t("msg.preview.order");
    case "attachment":
      return t("msg.preview.attachment");
    default:
      return systemText(entry.body, t);
  }
}
