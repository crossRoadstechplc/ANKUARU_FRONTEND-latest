import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  approveAdminListing,
  createAdminListing,
  deleteAdminListing,
  fetchAllAdminListings,
  rejectAdminListing,
  updateAdminListingStatus,
  type NewAdminListing,
} from "@/features/admin/api/admin.api";
import { queryKeys } from "@/shared/api/query-keys";

/** Every listing of one intent from the API: sell offers or buy inquiries. */
export function useAllAdminListings(intent?: "sell" | "buy") {
  return useQuery({
    queryKey: queryKeys.admin.allListings(intent ?? null),
    queryFn: () => fetchAllAdminListings(intent),
  });
}

/**
 * Listing actions for staff. Each refreshes every admin query, so tables,
 * the overview and the menu badges show the new state.
 */
export function useAdminListingActions() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
  return {
    approve: useMutation({
      mutationFn: (id: string) => approveAdminListing(id),
      onSuccess: refresh,
    }),
    reject: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason: string }) =>
        rejectAdminListing(id, reason),
      onSuccess: refresh,
    }),
    /** Close, reopen or flag a listing; review decisions use approve and reject. */
    setStatus: useMutation({
      mutationFn: ({ id, status }: { id: string; status: "Active" | "Closed" | "Flagged" }) =>
        updateAdminListingStatus(id, status),
      onSuccess: refresh,
    }),
    create: useMutation({
      mutationFn: (input: NewAdminListing) => createAdminListing(input),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => deleteAdminListing(id), onSuccess: refresh }),
  };
}
