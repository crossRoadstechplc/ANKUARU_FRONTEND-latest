import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  decideResourceRequest,
  fetchResourceRequests,
  resendResourceEmail,
  revokeResourceAccess,
  type AccessStatus,
} from "@/features/admin/api/content.api";
import { useLiveInterval } from "@/features/admin/hooks/use-live-interval";
import { queryKeys } from "@/shared/api/query-keys";

/** Access requests in one status; pending ones oldest first. */
export function useResourceRequests(status: AccessStatus, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.resourceRequests(status),
    queryFn: () => fetchResourceRequests(status),
    enabled,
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

/** Emails an approved request's resource again, optionally to a corrected address. */
export function useResendResourceEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, email }: { id: string; email: string | null }) =>
      resendResourceEmail(id, email),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.all }),
  });
}

/** Takes back approved access, then refreshes every list of requests. */
export function useRevokeResourceAccess() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note: string | null }) =>
      revokeResourceAccess(id, note),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.all }),
  });
}
