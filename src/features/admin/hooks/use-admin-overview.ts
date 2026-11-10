import { useQuery } from "@tanstack/react-query";

import { fetchAdminOverview } from "@/features/admin/api/admin.api";
import { useLiveInterval } from "@/features/admin/hooks/use-live-interval";
import { queryKeys } from "@/shared/api/query-keys";

/** Headline counts, refreshed every minute while live updates are on. */
export function useAdminOverview() {
  return useQuery({
    queryKey: queryKeys.admin.overview,
    queryFn: fetchAdminOverview,
    refetchInterval: useLiveInterval(60_000),
  });
}
