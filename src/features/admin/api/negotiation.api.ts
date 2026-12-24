import { authorizedFetch } from "@/features/auth/api/auth.api";
import type { Page } from "@/features/admin/api/admin.api";
import { apiError } from "@/shared/api/client";

/** Staff views of quotations, offers, orders and SMS/Telegram alerts (Phase 9). */

async function send(path: string, init?: RequestInit) {
  const response = await authorizedFetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw await apiError(response, "Admin request failed");
  return response;
}

async function page<T>(path: string, filters: Record<string, string>, cursor?: string | null) {
  const query = new URLSearchParams({ limit: "100" });
  for (const [key, value] of Object.entries(filters)) {
    if (value && value !== "all") query.set(key, value);
  }
  if (cursor) query.set("cursor", cursor);
  const response = await send(`${path}?${query}`);
  return {
    items: (await response.json()) as T[],
    nextCursor: response.headers.get("x-next-cursor"),
  } satisfies Page<T>;
}

type DealListing = {
  listing_id: string;
  listing_reference: string;
  listing_product: string;
};

export type AdminQuotation = DealListing & {
  id: string;
  inquiry_id: string;
  status: string;
  version: number;
  price_per_unit: string;
  currency: string;
  quantity: string;
  unit: string;
  valid_until: string;
  created_at: string;
  buyer_id: string;
  buyer_name: string | null;
  seller_id: string;
  seller_name: string | null;
};

export type AdminOffer = DealListing & {
  id: string;
  inquiry_id: string;
  status: string;
  price_per_unit: string;
  currency: string;
  quantity: string;
  unit: string;
  valid_until: string;
  created_at: string;
  from_id: string;
  from_name: string | null;
  to_id: string;
  to_name: string | null;
};

export type AdminOrder = DealListing & {
  id: string;
  reference: string;
  inquiry_id: string;
  status: string;
  quantity: string;
  unit: string;
  price_per_unit: string;
  currency: string;
  total_amount: string;
  created_at: string;
  updated_at: string | null;
  buyer_id: string;
  buyer_name: string | null;
  seller_id: string;
  seller_name: string | null;
};

export type DealKind = "quotations" | "offers" | "orders";
export type DealRow = { quotations: AdminQuotation; offers: AdminOffer; orders: AdminOrder };

export const fetchAdminDeals = <K extends DealKind>(
  kind: K,
  filters: { status: string; q: string },
  cursor?: string | null,
) => page<DealRow[K]>(`/api/admin/${kind}`, filters, cursor);

export type AlertStatus = "pending" | "sent" | "failed" | "skipped";
export type AlertChannel = "sms" | "telegram";

export type AlertDelivery = {
  id: string;
  channel: AlertChannel;
  event: string;
  status: AlertStatus;
  attempts: number;
  last_error: string | null;
  title: string;
  path: string;
  created_at: string;
  sent_at: string | null;
  next_attempt_at: string;
  account_id: string;
  account_name: string | null;
  /** Masked, e.g. +251912****34. */
  phone: string | null;
};

export type AlertChannels = { sms: boolean; telegram: boolean };

export type AlertSummary = {
  channels: AlertChannels;
  counts: { channel: AlertChannel; status: AlertStatus; count: number }[];
};

export const fetchAlerts = (filters: { status: string; channel: string }, cursor?: string | null) =>
  page<AlertDelivery>("/api/admin/alerts", filters, cursor);

export const fetchAlertSummary = async () =>
  (await (await send("/api/admin/alerts/summary")).json()) as AlertSummary;

export const retryAlert = async (id: string) =>
  (await (
    await send(`/api/admin/alerts/${encodeURIComponent(id)}/retry`, { method: "POST" })
  ).json()) as { id: string; status: AlertStatus };

export const ALERT_EVENTS = [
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
] as const;
export type AlertEvent = (typeof ALERT_EVENTS)[number];

export type NegotiationSettings = {
  dailyQuotationLimit: number;
  defaultQuotationValidityDays: number;
  defaultOfferValidityDays: number;
  maxAttachments: number;
  maxAttachmentBytes: number;
  supportedCurrencies: string[];
  deliveryTerms: string[];
  messageAlertCooldownMinutes: number;
  unansweredReminderDays: number;
  expiryReminderHours: number;
  showQuotationCount: boolean;
  dailyMessageLimit: number;
  dailyOfferLimit: number;
  dailyAttachmentLimit: number;
  smsAlerts: boolean;
  telegramAlerts: boolean;
  alertEvents: AlertEvent[];
};

export type MarketplaceSettings = {
  settings: NegotiationSettings;
  defaults: NegotiationSettings;
  channels: AlertChannels;
  updated_at: string | null;
};

export const fetchMarketplaceSettings = async () =>
  (await (await send("/api/admin/marketplace-settings")).json()) as MarketplaceSettings;

/** Saves only the fields given; the server checks the whole result. */
export const updateMarketplaceSettings = async (changes: Partial<NegotiationSettings>) =>
  (await (
    await send("/api/admin/marketplace-settings", {
      method: "PATCH",
      body: JSON.stringify(changes),
    })
  ).json()) as MarketplaceSettings;
