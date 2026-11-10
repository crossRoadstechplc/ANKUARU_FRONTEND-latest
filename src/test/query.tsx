import { QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { useSessionStore } from "@/features/auth/stores/session-store";
import { createQueryClient } from "@/shared/api/query-client";
import { hydrate } from "@/shared/lib/persisted-store";

function testQueryClient() {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { ...client.getDefaultOptions().queries, retry: false } });
  return client;
}

/** A signed-in session, saved in the format used before the session store existed. */
export function storeSession(userId = "trader-1") {
  // Resetting a persisted store also writes its empty state, so reset first.
  useSessionStore.setState(useSessionStore.getInitialState());
  localStorage.setItem(
    "ankuaru-session",
    JSON.stringify({
      token: "t".repeat(43),
      expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      user: {
        id: userId,
        email: "trader@example.com",
        display_name: "Sidama Union",
        role: "both",
        account_role: "user",
        verified: false,
        status: "Active",
      },
    }),
  );
  // Read it now, as a page would on load.
  hydrate(useSessionStore);
}

/** A `render` wrapper that gives each rendered tree its own query client. */
export function QueryWrapper({ children }: { children: ReactNode }) {
  const [client] = useState(testQueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
