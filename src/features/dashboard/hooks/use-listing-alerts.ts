import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useSession } from "@/features/auth/hooks/use-session";
import {
  createListingAlert,
  deleteListingAlert,
  fetchListingAlerts,
  previewListingAlert,
  saveListingAlert,
  type ListingAlertInput,
} from "@/features/dashboard/api/alerts.api";
import { queryKeys } from "@/shared/api/query-keys";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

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

/**
 * How many live listings a draft alert matches, checked by the server with the same
 * rules that send notifications. Waits for a pause in typing before asking.
 */
export function useAlertPreview(input: ListingAlertInput) {
  const signedIn = useSession().status === "signed-in";
  const body = JSON.stringify(input);
  const settled = useDebouncedValue(body, 350);
  const query = useQuery({
    queryKey: [...queryKeys.me.alerts, "preview", settled],
    queryFn: () => previewListingAlert(JSON.parse(settled) as ListingAlertInput),
    enabled: signedIn,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
  return {
    total: query.data?.total ?? null,
    items: query.data?.items ?? [],
    isFetching: query.isFetching || settled !== body,
    error: query.error,
  };
}
