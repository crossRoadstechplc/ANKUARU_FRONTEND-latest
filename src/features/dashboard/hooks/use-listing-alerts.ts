import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useSession } from "@/features/auth/hooks/use-session";
import {
  createListingAlert,
  deleteListingAlert,
  fetchListingAlerts,
  saveListingAlert,
  type ListingAlertInput,
} from "@/features/dashboard/api/alerts.api";
import { queryKeys } from "@/shared/api/query-keys";

export function useListingAlerts() {
  const signedIn = useSession().status === "signed-in";
  const query = useQuery({
    queryKey: queryKeys.me.alerts,
    queryFn: fetchListingAlerts,
    enabled: signedIn,
  });
  return { ...query, alerts: query.data ?? [], isPending: query.isLoading };
}

/** Creates (no id) or replaces (with id) an alert, then reloads the list. */
export function useSaveListingAlert() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: ListingAlertInput }) =>
      id ? saveListingAlert(id, input) : createListingAlert(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.me.alerts }),
  });
}

export function useDeleteListingAlert() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteListingAlert,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.me.alerts }),
  });
}
