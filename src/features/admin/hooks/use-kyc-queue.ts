import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchAdminVerifications, reviewVerification } from "@/features/admin/api/admin.api";
import { useLiveInterval } from "@/features/admin/hooks/use-live-interval";
import { queryKeys } from "@/shared/api/query-keys";

/** Pending verification requests (the API lists them first), up to `count`. */
export function usePendingKyc(count: number) {
  return useQuery({
    queryKey: queryKeys.admin.verifications,
    queryFn: fetchAdminVerifications,
    select: (requests) =>
      requests.filter((request) => request.status === "Pending").slice(0, count),
    refetchInterval: useLiveInterval(60_000),
  });
}

/** Approves or declines one request, then refreshes every admin view. */
export function useReviewKyc() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: "Approved" | "Declined" }) =>
      reviewVerification(id, decision),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.all }),
  });
}
