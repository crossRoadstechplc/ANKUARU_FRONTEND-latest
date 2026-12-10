import { readSession } from "@/features/auth/lib/session";
import { ApiRequestError } from "@/shared/api/client";

/** What a signed-in-only page's loader returns to a signed-out visitor. */
export const LOCKED = { locked: true } as const;

/**
 * Loader for pages only signed-in visitors may open (the route must also set
 * `ssr: false`: the session lives in the browser). Signed out, or the API refused
 * the session, it returns `LOCKED` and the page shows `SignInGate`; after signing
 * in, the sign-in modal reloads the route and `load` runs. Nothing is thrown, so
 * no error boundary is involved.
 */
export async function loadSignedIn<T extends object>(load: () => Promise<T>) {
  if (!readSession()) return LOCKED;
  try {
    return { locked: false as const, ...(await load()) };
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) return LOCKED;
    throw error;
  }
}
