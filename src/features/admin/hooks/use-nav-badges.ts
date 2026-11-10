import type { NavBadge } from "@/features/admin/components/shell/admin-nav";
import { useAdminOverview } from "@/features/admin/hooks/use-admin-overview";

/** Counts of work waiting, for menu badges and notifications, from the API. */
export function useNavBadges(): Record<NavBadge, number> {
  const overview = useAdminOverview().data;
  return {
    kyc: overview?.pending_verifications ?? 0,
    approvals: overview?.pending_review ?? 0,
    offers: overview?.pending_offers ?? 0,
    inquiries: overview?.pending_inquiries ?? 0,
  };
}
