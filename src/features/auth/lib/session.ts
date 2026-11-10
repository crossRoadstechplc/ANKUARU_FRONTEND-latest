import {
  activeSession,
  useSessionStore,
  type StoredSession,
} from "@/features/auth/stores/session-store";
import { hydrate } from "@/shared/lib/persisted-store";

export type { AccountUser, StoredSession } from "@/features/auth/stores/session-store";

/** The stored session, or null when there is none or it has expired. */
export function readSession(): StoredSession | null {
  // Requests can start before any component has hydrated the store.
  hydrate(useSessionStore);
  return activeSession(useSessionStore.getState());
}

export function saveSession(session: StoredSession) {
  useSessionStore.getState().start(session);
}

export function clearSession() {
  useSessionStore.getState().end();
}

/** The Authorization header for the stored session, or no headers when signed out. */
export function authHeaders(): Record<string, string> {
  const session = readSession();
  return session ? { authorization: `Bearer ${session.token}` } : {};
}

/** Relative app path only — never an open redirect. */
export function safeNextPath(next: unknown) {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//")) {
    return undefined;
  }
  return next;
}

export function postingPath(intent?: "buy" | "sell") {
  return `/dashboard/post-listing${intent ? `?intent=${intent}` : ""}`;
}
