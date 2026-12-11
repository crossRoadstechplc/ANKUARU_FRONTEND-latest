import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchAnnouncements,
  publishAnnouncement,
  withdrawAnnouncement,
  type AnnouncementInput,
} from "@/features/admin/api/announcements.api";
import { queryKeys } from "@/shared/api/query-keys";

export function useAnnouncements(page: number, pageSize: number) {
  return useQuery({
    queryKey: [...queryKeys.admin.announcements, page, pageSize],
    queryFn: () => fetchAnnouncements(page, pageSize),
    placeholderData: keepPreviousData,
  });
}

export function usePublishAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AnnouncementInput) => publishAnnouncement(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.announcements }),
  });
}

export function useWithdrawAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => withdrawAnnouncement(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.announcements }),
  });
}
