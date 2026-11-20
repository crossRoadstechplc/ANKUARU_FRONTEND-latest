import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useSession } from "@/features/auth/hooks/use-session";
import {
  fetchPreferences,
  updatePreferences,
  type UserPreferences,
} from "@/features/dashboard/api/preferences.api";
import { queryKeys } from "@/shared/api/query-keys";

/** The signed-in account's saved settings. */
export function usePreferences() {
  const signedIn = useSession().status === "signed-in";
  const query = useQuery({
    queryKey: queryKeys.me.preferences,
    queryFn: fetchPreferences,
    enabled: signedIn,
  });
  return { ...query, preferences: query.data, isPending: query.isLoading };
}

/** Saves a change optimistically, rolling back if the API refuses it. */
export function useUpdatePreferences() {
  const queryClient = useQueryClient();
  const key = queryKeys.me.preferences;
  return useMutation({
    mutationFn: (changes: Partial<UserPreferences>) => updatePreferences(changes),
    onMutate: async (changes) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<UserPreferences>(key);
      if (previous) queryClient.setQueryData<UserPreferences>(key, { ...previous, ...changes });
      return { previous };
    },
    onError: (_error, _changes, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: (saved) => queryClient.setQueryData(key, saved),
  });
}
