import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchContactMessages,
  setContactMessageStatus,
  type ContactStatus,
} from "@/features/admin/api/contact.api";
import { useLiveInterval } from "@/features/admin/hooks/use-live-interval";
import { queryKeys } from "@/shared/api/query-keys";

/** Contact us messages in one status, newest first. */
export function useContactMessages(status: ContactStatus) {
  return useQuery({
    queryKey: queryKeys.admin.contactMessages(status),
    queryFn: () => fetchContactMessages(status),
    refetchInterval: useLiveInterval(60_000),
  });
}

/** Marks a message handled (or new again), then refreshes both tabs. */
export function useSetContactMessageStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ContactStatus }) =>
      setContactMessageStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "contact-messages"] }),
  });
}
