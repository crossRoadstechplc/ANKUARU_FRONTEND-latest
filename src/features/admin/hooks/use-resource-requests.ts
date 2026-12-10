import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  decideResourceRequest,
  fetchResourceRequests,
  type AccessStatus,
} from "@/features/admin/api/content.api";
import { useLiveInterval } from "@/features/admin/hooks/use-live-interval";
import { queryKeys } from "@/shared/api/query-keys";

/** Access requests in one status; pending ones oldest first. */
export function useResourceRequests(status: AccessStatus) {
  return useQuery({
    queryKey: queryKeys.admin.resourceRequests(status),
    queryFn: () => fetchResourceRequests(status),
    refetchInterval: useLiveInterval(60_000),
  });
}

/** Approves or rejects a request, then refreshes every list of requests. */
export function useDecideResourceRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      decision,
      note,
    }: {
      id: string;
      decision: "approve" | "reject";
      note: string | null;
    }) => decideResourceRequest(id, decision, note),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.all }),
  });
}
