import { QueryClient } from "@tanstack/react-query";

import { ApiRequestError } from "@/shared/api/client";

/** Shared defaults: brief caching, and no retries for requests the API refused. */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failures, error) =>
          !(error instanceof ApiRequestError && error.status < 500) && failures < 2,
      },
    },
  });
}
