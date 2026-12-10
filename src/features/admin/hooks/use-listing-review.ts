import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  approveAdminListing,
  fetchAdminListingPage,
  fetchAdminListings,
  rejectAdminListing,
} from "@/features/admin/api/admin.api";
import { useLiveInterval } from "@/features/admin/hooks/use-live-interval";
import { queryKeys } from "@/shared/api/query-keys";

/** How many waiting listings the review page shows at once. */
export const REVIEW_QUEUE_SIZE = 50;

/**
 * Listings waiting for a staff decision, oldest first so nobody waits longest.
 * The API sorts them, so the oldest are always shown however long the queue is;
 * `total` is how many are waiting in all.
 */
export function useReviewQueue() {
  return useQuery({
    queryKey: queryKeys.admin.listings("Pending Review"),
    queryFn: () =>
      fetchAdminListingPage({
        status: "Pending Review",
        sort: "created",
        dir: "asc",
        page_size: REVIEW_QUEUE_SIZE,
      }),
    refetchInterval: useLiveInterval(60_000),
  });
}

/** The newest listings in any status, for the dashboard. */
export function useRecentListings(count: number) {
  return useQuery({
    queryKey: [...queryKeys.admin.listings(null), count] as const,
    // The API returns the newest first, so only `count` are asked for.
    queryFn: () => fetchAdminListings(undefined, count),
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
