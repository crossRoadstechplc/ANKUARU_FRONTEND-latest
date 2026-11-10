import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  approveAdminListing,
  fetchAdminListings,
  rejectAdminListing,
} from "@/features/admin/api/admin.api";
import { useLiveInterval } from "@/features/admin/hooks/use-live-interval";
import { queryKeys } from "@/shared/api/query-keys";

/** Listings waiting for a staff decision, oldest first so nobody waits longest. */
export function useReviewQueue() {
  return useQuery({
    queryKey: queryKeys.admin.listings("Pending Review"),
    queryFn: () => fetchAdminListings("Pending Review"),
    select: (listings) =>
      [...listings].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      ),
    refetchInterval: useLiveInterval(60_000),
  });
}

/** The newest listings in any status, for the dashboard. */
export function useRecentListings(count: number) {
  return useQuery({
    queryKey: queryKeys.admin.listings(null),
    queryFn: () => fetchAdminListings(),
    select: (listings) =>
      [...listings]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, count),
    refetchInterval: useLiveInterval(60_000),
  });
}

/** Approves or rejects a listing, then refreshes admin views and the public market. */
export function useReviewListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, decision, reason }: ReviewDecision) =>
      decision === "approve" ? approveAdminListing(id) : rejectAdminListing(id, reason ?? ""),
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      await queryClient.invalidateQueries({ queryKey: queryKeys.listings.all });
    },
  });
}

export type ReviewDecision = { id: string; decision: "approve" | "reject"; reason?: string };
