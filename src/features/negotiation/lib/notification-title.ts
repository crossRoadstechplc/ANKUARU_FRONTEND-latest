import type { AppNotification } from "@/features/dashboard/api/notifications.api";
import type { MessageKey } from "@/shared/i18n/use-language";

/** Notification kinds about quotations, offers, messages and orders, which have translated headlines. */
const DEAL_KINDS = new Set<string>([
  "message_received",
  "quotation_received",
  "quotation_updated",
  "quotation_withdrawn",
  "quotation_shortlisted",
  "quotation_declined",
  "quotation_accepted",
  "quotation_expired",
  "quotation_expiring",
  "quotation_unsuccessful",
  "quotations_waiting",
  "offer_received",
  "offer_accepted",
  "offer_declined",
  "offer_withdrawn",
  "offer_expired",
  "order_created",
  "order_updated",
]);

export const isDealNotification = (item: Pick<AppNotification, "kind">) =>
  DEAL_KINDS.has(item.kind);

/**
 * A notification's title: in English the server's detailed title; in other
 * languages the translated headline for its kind, as SMS alerts use.
 */
export function notificationTitle(
  item: Pick<AppNotification, "kind" | "title">,
  language: string,
  t: (key: MessageKey) => string,
) {
  if (language === "en" || !isDealNotification(item)) return item.title;
  return t(`notif.kind.${item.kind}` as MessageKey);
}
