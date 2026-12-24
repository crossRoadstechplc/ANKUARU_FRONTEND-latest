import { authorizedFetch } from "@/features/auth/api/auth.api";
import { apiError } from "@/shared/api/client";

export type AppNotification = {
  id: string;
  kind:
    | "listing_alert"
    | "listing_viewed"
    | "announcement"
    | "resource_access"
    | "lot_dispatched"
    | "lot_discrepancy"
    | "lot_recall"
    | NegotiationNotificationKind;
  title: string;
  body: string | null;
  listing_id: string | null;
  alert_id: string | null;
  /** The resource a resource_access notification is about. */
  resource_id: string | null;
  /** The announcement an announcement notification copies. */
  announcement_id: string | null;
  /** The conversation a negotiation notification is about. */
  inquiry_id?: string | null;
  order_id?: string | null;
  read_at: string | null;
  created_at: string;
};

/** Quotation, offer, message and order notices; each points at a conversation. */
export type NegotiationNotificationKind =
  | "message_received"
  | "quotation_received"
  | "quotation_updated"
  | "quotation_withdrawn"
  | "quotation_shortlisted"
  | "quotation_declined"
  | "quotation_accepted"
  | "quotation_expired"
  | "quotation_unsuccessful"
  | "offer_received"
  | "offer_accepted"
  | "offer_declined"
  | "offer_withdrawn"
  | "offer_expired"
  | "order_created"
  | "order_updated"
  | "quotation_expiring"
  | "quotations_waiting";

export type NotificationFeed = { data: AppNotification[]; unread_count: number };

export async function fetchNotifications(): Promise<NotificationFeed> {
  const response = await authorizedFetch("/api/notifications");
  if (!response.ok) throw await apiError(response, "Unable to load notifications");
  return (await response.json()) as NotificationFeed;
}

export async function markNotificationRead(id: string): Promise<{ unread_count: number }> {
  const response = await authorizedFetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: "POST",
  });
  if (!response.ok) throw await apiError(response, "Unable to update the notification");
  return (await response.json()) as { unread_count: number };
}

export async function markAllNotificationsRead(): Promise<{ unread_count: number }> {
  const response = await authorizedFetch("/api/notifications/read-all", { method: "POST" });
  if (!response.ok) throw await apiError(response, "Unable to update notifications");
  return (await response.json()) as { unread_count: number };
}

/** An announcement from the ANKUARU team, as one trader received it. */
export type ReceivedAnnouncement = {
  id: string;
  title: string;
  body: string;
  link: string | null;
  created_at: string;
  notification_id: string;
  read_at: string | null;
};

export async function fetchMyAnnouncements(): Promise<ReceivedAnnouncement[]> {
  const response = await authorizedFetch("/api/announcements");
  if (!response.ok) throw await apiError(response, "Unable to load announcements");
  return (await response.json()) as ReceivedAnnouncement[];
}
