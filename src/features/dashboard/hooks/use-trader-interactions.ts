import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { fetchMyResourceRequests } from "@/features/admin/api/content.api";
import { fetchTraderInteractions } from "@/features/dashboard/api/trader-dashboard.api";
import type { DashActivity } from "@/features/dashboard/data/dashboard";
import { queryKeys } from "@/shared/api/query-keys";
import { currentLanguage, translate, translatePluralIn } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";
import { statusLabel } from "@/features/dashboard/components/ui/workspace";
import { valueLabel } from "@/features/dashboard/lib/listing-alert-options";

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
 * entries: inquiry status changes, alert matches, views of their listings and
 * resource access requests.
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
  const { language } = useLanguage();
  const accessRequests = requests.data;
  const items = useMemo(() => {
    const updates: DashActivity[] = (data?.inquiry_updates ?? []).map((event) => {
      const who = event.by_me
        ? translate("act.you")
        : (event.counterpart_name ?? translate("act.otherTrader"));
      return {
        id: `inquiry-update-${event.id}`,
        kind: "inquiry_update",
        title: translate("act.markedInquiry", { who, status: statusLabel(event.to_status) }),
        detail: `${event.listing_reference} · ${valueLabel(readable(event.product))}${translate(event.incoming ? "act.received" : "act.sent")}`,
        at: event.created_at,
        onMyListing: event.incoming && !event.by_me,
      };
    });
    const matches: DashActivity[] = (data?.alert_matches ?? []).map((match) => ({
      id: `alert-match-${match.listing_id}-${match.listing_status ?? ""}`,
      kind: "alert_match",
      title: translatePluralIn(currentLanguage(), "act.matched", match.traders, {
        reference: match.listing_reference,
      }),
      detail: `${valueLabel(readable(match.product))}${match.listing_status === "Closing Soon" ? translate("act.whenClosing") : ""}`,
      at: match.last_at,
      onMyListing: true,
    }));
    const views: DashActivity[] = (data?.listing_views ?? []).map((entry) => ({
      id: `listing-views-${entry.listing_id}-${entry.day}`,
      kind: "view",
      title: translatePluralIn(currentLanguage(), "act.viewed", entry.views, {
        reference: entry.listing_reference,
      }),
      detail: `${valueLabel(readable(entry.product))}${
        entry.traders > 0
          ? ` · ${translatePluralIn(currentLanguage(), "act.byTraders", entry.traders)}`
          : ""
      }`,
      at: entry.last_at,
      intent: entry.intent,
      onMyListing: true,
    }));
    const access: DashActivity[] = (accessRequests ?? []).map((request) => ({
      id: `resource-access-${request.id}`,
      kind: "resource_access",
      title:
        request.status === "Pending"
          ? translate("act.requestedAccess", { title: request.resource_title })
          : translate(
              request.status === "Approved"
                ? "act.accessGranted"
                : request.status === "Revoked"
                  ? "act.accessRevoked"
                  : "act.accessDeclined",
              {
                title: request.resource_title,
              },
            ),
      detail: request.decision_note ?? request.resource_provider ?? translate("act.resources"),
      at: request.updated_at,
    }));
    return [...updates, ...matches, ...views, ...access];
    // Wording follows the interface language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, accessRequests, language]);

  return {
    items,
    isPending: interactions.isPending || requests.isPending,
  };
}
