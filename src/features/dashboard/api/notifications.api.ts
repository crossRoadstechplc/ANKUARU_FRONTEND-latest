import { authorizedFetch } from "@/features/auth/api/auth.api";
import { apiError } from "@/shared/api/client";

export type AppNotification = {
  id: string;
  kind:
    | "listing_alert"
    | "listing_viewed"
    | "resource_access"
    | "lot_dispatched"
    | "lot_discrepancy"
    | "lot_recall";
  title: string;
  body: string | null;
  listing_id: string | null;
  alert_id: string | null;
  /** The resource a resource_access notification is about. */
  resource_id: string | null;
  read_at: string | null;
  created_at: string;
};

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
