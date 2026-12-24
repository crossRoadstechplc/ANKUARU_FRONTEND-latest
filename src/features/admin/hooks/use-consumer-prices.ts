import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createPriceItem,
  createPriceLocation,
  deleteConsumerPrice,
  fetchConsumerPrices,
  fetchLastPrices,
  fetchPriceItems,
  fetchPriceLocations,
  saveConsumerPrices,
  updateConsumerPrice,
  updatePriceItem,
  updatePriceLocation,
  type ItemInput,
  type LocationInput,
  type PriceChange,
} from "@/features/admin/api/consumer-prices.api";
import { queryKeys } from "@/shared/api/query-keys";

export function usePriceItems() {
  return useQuery({ queryKey: queryKeys.admin.consumerPriceItems, queryFn: fetchPriceItems });
}

export function usePriceLocations() {
  return useQuery({
    queryKey: queryKeys.admin.consumerPriceLocations,
    queryFn: fetchPriceLocations,
  });
}

/** Each item's newest price at one place, for the entry grid. */
export function useLastPrices(locationId: string) {
  return useQuery({
    queryKey: queryKeys.admin.consumerPricesLast(locationId),
    queryFn: () => fetchLastPrices(locationId),
    enabled: Boolean(locationId),
  });
}

export function usePriceHistory(filters: Record<string, string>) {
  return useInfiniteQuery({
    queryKey: queryKeys.admin.consumerPriceHistory(filters),
    queryFn: ({ pageParam }) => fetchConsumerPrices(filters, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
  });
}

/** Saving, correcting or removing prices refreshes everything consumer-price related. */
function useRefresh() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.consumerPrices });
}

export function usePriceMutations() {
  const refresh = useRefresh();
  return {
    save: useMutation({ mutationFn: saveConsumerPrices, onSuccess: refresh }),
    update: useMutation({
      mutationFn: ({ id, change }: { id: string; change: PriceChange }) =>
        updateConsumerPrice(id, change),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: deleteConsumerPrice, onSuccess: refresh }),
  };
}

export function useCatalogMutations() {
  const refresh = useRefresh();
  return {
    createItem: useMutation({
      mutationFn: (input: ItemInput) => createPriceItem(input),
      onSuccess: refresh,
    }),
    updateItem: useMutation({
      mutationFn: ({ id, input }: { id: string; input: Partial<ItemInput> }) =>
        updatePriceItem(id, input),
      onSuccess: refresh,
    }),
    createLocation: useMutation({
      mutationFn: (input: LocationInput) => createPriceLocation(input),
      onSuccess: refresh,
    }),
    updateLocation: useMutation({
      mutationFn: ({ id, input }: { id: string; input: Partial<LocationInput> }) =>
        updatePriceLocation(id, input),
      onSuccess: refresh,
    }),
  };
}
