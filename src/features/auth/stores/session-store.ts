import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  browserStorage,
  registerPersistedStore,
  type Hydratable,
} from "@/shared/lib/persisted-store";

/** The signed-in trader, as returned by the API's /api/auth endpoints. */
export type AccountUser = {
  id: string;
  /** Null for trader accounts, which sign in with their phone and PIN. */
  email: string | null;
  display_name: string;
  business_name?: string | null;
  /** Optional while refreshing sessions created before KYC fields were added. */
  phone?: string | null;
  city?: string | null;
  phone_verified?: boolean;
  verification_tier?: "registered" | "individual" | "business";
  role: "buyer" | "seller" | "both";
  /** "user" for traders; staff accounts hold one of the staff roles. */
  account_role: "user" | "moderator" | "content_manager" | "platform_admin" | "super_admin";
  verified: boolean;
  status: "Active" | "Pending" | "Suspended";
  /** Whether the trader has set their sign-in PIN (after the first SMS-code sign-in). */
  has_pin?: boolean;
};

export type StoredSession = {
  token: string;
  expiresAt: string;
  user: AccountUser;
};

type SessionState = Hydratable & {
  session: StoredSession | null;
  start: (session: StoredSession) => void;
  /** Replaces the stored account details, e.g. after an admin changed this account's role. */
  updateUser: (user: AccountUser) => void;
  /** Moves the expiry later after the API renewed the session. */
  renew: (expiresAt: string) => void;
  end: () => void;
};

export const useSessionStore = registerPersistedStore(
  create<SessionState>()(
    persist(
      (set) => ({
        session: null,
        hydrated: false,
        start: (session) => set({ session }),
        updateUser: (user) =>
          set(({ session }) => (session ? { session: { ...session, user } } : {})),
        renew: (expiresAt) =>
          set(({ session }) => (session ? { session: { ...session, expiresAt } } : {})),
        end: () => set({ session: null }),
      }),
      {
        name: "ankuaru-session",
        // Before the store, the key held the session object itself.
        storage: browserStorage<Pick<SessionState, "session">>((raw) =>
          raw ? { session: JSON.parse(raw) as StoredSession } : undefined,
        ),
        partialize: ({ session }) => ({ session }),
        skipHydration: true,
        onRehydrateStorage: () => () => useSessionStore.setState({ hydrated: true }),
      },
    ),
  ),
);

/** The session while it is unexpired, or null. */
export function activeSession({ session }: Pick<SessionState, "session">) {
  return session?.token && new Date(session.expiresAt).getTime() > Date.now() ? session : null;
}
