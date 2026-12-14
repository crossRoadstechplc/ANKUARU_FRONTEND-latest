import { authorizedFetch } from "@/features/auth/api/auth.api";
import { apiError } from "@/shared/api/client";
import type { RangeDays } from "@/features/dashboard/lib/trader-stats";

export type TraderDashboard = {
  days: RangeDays;
  totals: {
    received: number;
    previous_received: number;
    sent: number;
    previous_sent: number;
    posted: number;
    previous_posted: number;
    active_listings: number;
    new_received: number;
  };
  daily: { day: string; received: number; sent: number; posted: number }[];
};

/** Period totals and daily activity for the signed-in trader. */
export async function fetchTraderDashboard(days: RangeDays): Promise<TraderDashboard> {
  const response = await authorizedFetch(`/api/my-dashboard?days=${days}`);
  if (!response.ok) throw await apiError(response, "Unable to load your dashboard");
  return (await response.json()) as TraderDashboard;
}

/** What happened around the trader's own listings and conversations. */
export type TraderInteractions = {
  inquiry_updates: {
    id: string;
    inquiry_id: string;
    listing_id: string;
    listing_reference: string;
    product: string;
    from_status: string | null;
    to_status: string;
    /** The trader made the change themselves. */
    by_me: boolean;
    /** The trader is the seller: the inquiry came to them. */
    incoming: boolean;
    counterpart_name: string | null;
    created_at: string;
  }[];
  alert_matches: {
    listing_id: string;
    listing_reference: string;
    product: string;
    listing_status: string | null;
    /** How many traders' alerts the listing matched. */
    traders: number;
    last_at: string;
  }[];
  /** Views of the trader's listings, per listing and day (missing on older API versions). */
  listing_views?: {
    listing_id: string;
    listing_reference: string;
    product: string;
    intent: "buy" | "sell";
    /** Addis Ababa date, "2026-11-19". */
    day: string;
    views: number;
    /** How many of the viewers were signed-in traders. */
    traders: number;
    last_at: string;
  }[];
};

export async function fetchTraderInteractions(): Promise<TraderInteractions> {
  const response = await authorizedFetch("/api/my-activity");
  if (!response.ok) throw await apiError(response, "Unable to load your activity");
  return (await response.json()) as TraderInteractions;
}
