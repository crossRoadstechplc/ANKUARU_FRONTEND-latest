import type { QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { useSessionStore } from "@/features/auth/stores/session-store";
import { queryKeys } from "@/shared/api/query-keys";

/** Drops account-specific cached data when the account signs out or another signs in. */
export function useTraderCacheReset(queryClient: QueryClient) {
  useEffect(
    () =>
      useSessionStore.subscribe((state, previous) => {
        if (state.session?.user.id !== previous.session?.user.id) {
          queryClient.removeQueries({ queryKey: queryKeys.me.all });
          queryClient.removeQueries({ queryKey: queryKeys.admin.all });
          // Prices and exchange rates are for signed-in traders: reload with (or without) them.
          queryClient.removeQueries({ queryKey: queryKeys.bankForex });
          queryClient.removeQueries({ queryKey: queryKeys.bankForexHistory });
          void queryClient.invalidateQueries({ queryKey: queryKeys.listings.all });
        }
      }),
    [queryClient],
  );
}
