import { activeSession, useSessionStore } from "@/features/auth/stores/session-store";
import { useHydrated } from "@/shared/lib/persisted-store";

/** "unknown" until the browser has been checked; the server never knows. */
export type SessionStatus = "unknown" | "signed-in" | "signed-out";

/** The signed-in trader, or null; `status` tells "not yet checked" from "signed out". */
export function useSession() {
  useHydrated(useSessionStore);
  const hydrated = useSessionStore((state) => state.hydrated);
  const user = useSessionStore((state) => activeSession(state)?.user ?? null);
  const status: SessionStatus = !hydrated ? "unknown" : user ? "signed-in" : "signed-out";
  return { status, user };
}

export function useSignedIn() {
  return useSession().status === "signed-in";
}
