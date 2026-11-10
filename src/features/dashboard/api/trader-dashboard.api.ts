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
