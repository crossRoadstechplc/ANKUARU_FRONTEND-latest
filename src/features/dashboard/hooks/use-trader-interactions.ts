import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { fetchMyResourceRequests } from "@/features/admin/api/content.api";
import { fetchTraderInteractions } from "@/features/dashboard/api/trader-dashboard.api";
import type { DashActivity } from "@/features/dashboard/data/dashboard";
import { queryKeys } from "@/shared/api/query-keys";

/** "export-coffee" → "Export Coffee"; catalog names pass through. */
const readable = (value: string) =>
  /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)
    ? value.replace(
        /(^|-)([a-z])/g,
        (_, dash: string, letter: string) => `${dash ? " " : ""}${letter.toUpperCase()}`,
      )
    : value.split(" / ")[0]!.trim();

/**
 * Interactions around the trader's own listings and requests, as timeline
 * entries: inquiry status changes, alert matches and resource access requests.
 */
export function useTraderInteractions(): { items: DashActivity[]; isPending: boolean } {
  const interactions = useQuery({
    queryKey: queryKeys.me.interactions,
    queryFn: fetchTraderInteractions,
  });
  const requests = useQuery({
    queryKey: queryKeys.me.resourceRequests,
    queryFn: fetchMyResourceRequests,
  });

  const data = interactions.data;
  const accessRequests = requests.data;
  const items = useMemo(() => {
    const updates: DashActivity[] = (data?.inquiry_updates ?? []).map((event) => {
      const who = event.by_me ? "You" : (event.counterpart_name ?? "The other trader");
      return {
        id: `inquiry-update-${event.id}`,
        kind: "inquiry_update",
        title: `${who} marked the inquiry ${event.to_status}`,
        detail: `${event.listing_reference} · ${readable(event.product)}${event.incoming ? " · received" : " · sent"}`,
        at: event.created_at,
      };
    });
    const matches: DashActivity[] = (data?.alert_matches ?? []).map((match) => ({
      id: `alert-match-${match.listing_id}-${match.listing_status ?? ""}`,
      kind: "alert_match",
      title: `${match.listing_reference} matched ${match.traders} trader${match.traders === 1 ? "'s" : "s'"} alerts`,
      detail: `${readable(match.product)}${match.listing_status === "Closing Soon" ? " · when closing soon" : ""}`,
      at: match.last_at,
    }));
    const access: DashActivity[] = (accessRequests ?? []).map((request) => ({
      id: `resource-access-${request.id}`,
      kind: "resource_access",
      title:
        request.status === "Pending"
          ? `You requested access to ${request.resource_title}`
          : `Access ${request.status === "Approved" ? "granted" : "declined"}: ${request.resource_title}`,
      detail: request.decision_note ?? request.resource_provider ?? "Resources",
      at: request.updated_at,
    }));
    return [...updates, ...matches, ...access];
  }, [data, accessRequests]);

  return {
    items,
    isPending: interactions.isPending || requests.isPending,
  };
}
