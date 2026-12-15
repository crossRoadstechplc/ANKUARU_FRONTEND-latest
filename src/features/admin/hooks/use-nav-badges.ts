import { useQuery } from "@tanstack/react-query";

import { fetchNewContactCount } from "@/features/admin/api/contact.api";
import type { NavBadge } from "@/features/admin/components/shell/admin-nav";
import { useAdminAccess } from "@/features/admin/hooks/use-admin-access";
import { useAdminOverview } from "@/features/admin/hooks/use-admin-overview";
import { useResourceRequests } from "@/features/admin/hooks/use-resource-requests";
import { useLiveInterval } from "@/features/admin/hooks/use-live-interval";
import { queryKeys } from "@/shared/api/query-keys";

/** Counts of work waiting, for menu badges and notifications, from the API. */
export function useNavBadges(): Record<NavBadge, number> {
  const overview = useAdminOverview().data;
  // Only staff who may read the messages are asked (the API refuses the others).
  const { can } = useAdminAccess();
  const canReadMessages = can("users.manage");
  // Traders' resource access requests come to content staff to decide.
  const canDecideResources = can("content.manage");
  const resourceRequests = useResourceRequests("Pending", canDecideResources);
  const messages = useQuery({
    queryKey: queryKeys.admin.contactMessagesNew,
    queryFn: fetchNewContactCount,
    enabled: canReadMessages,
    refetchInterval: useLiveInterval(60_000),
  });
  return {
    kyc: overview?.pending_verifications ?? 0,
    approvals: overview?.pending_review ?? 0,
    offers: overview?.pending_offers ?? 0,
    inquiries: overview?.pending_inquiries ?? 0,
    messages: canReadMessages ? (messages.data ?? 0) : 0,
    resources: canDecideResources ? (resourceRequests.data?.length ?? 0) : 0,
  };
}
