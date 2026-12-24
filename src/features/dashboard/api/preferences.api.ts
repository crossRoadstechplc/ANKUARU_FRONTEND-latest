import { authorizedFetch } from "@/features/auth/api/auth.api";
import { apiError } from "@/shared/api/client";

/** The signed-in account's saved settings (defaults until first changed). */
export type UserPreferences = {
  language: "en" | "am" | "om" | "ti";
  currency: "USD" | "ETB";
  notify_inquiries: boolean;
  notify_listing_updates: boolean;
  notify_market_news: boolean;
  /** SMS alerts to the verified phone about conversations, quotations and orders. */
  alert_sms: boolean;
  /** Telegram alerts from the ANKUARU bot, for accounts that sign in with Telegram. */
  alert_telegram: boolean;
};

export async function fetchPreferences(): Promise<UserPreferences> {
  const response = await authorizedFetch("/api/auth/me/preferences");
  if (!response.ok) throw await apiError(response, "Unable to load your settings");
  return ((await response.json()) as { preferences: UserPreferences }).preferences;
}

/** Saves only the fields given; returns every preference as stored. */
export async function updatePreferences(
  changes: Partial<UserPreferences>,
): Promise<UserPreferences> {
  const response = await authorizedFetch("/api/auth/me/preferences", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(changes),
  });
  if (!response.ok) throw await apiError(response, "Unable to save your settings");
  return ((await response.json()) as { preferences: UserPreferences }).preferences;
}
