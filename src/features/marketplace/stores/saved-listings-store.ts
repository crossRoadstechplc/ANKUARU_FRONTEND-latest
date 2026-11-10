import { create } from "zustand";
import { persist } from "zustand/middleware";

import { isDemoListingId } from "@/shared/lib/clear-demo-data";
import {
  browserStorage,
  registerPersistedStore,
  type Hydratable,
} from "@/shared/lib/persisted-store";

type SavedListingsState = Hydratable & {
  savedIds: string[];
  toggleSaved: (id: string) => void;
};

/** Listing IDs the visitor bookmarked on this device. */
export const useSavedListingsStore = registerPersistedStore(
  create<SavedListingsState>()(
    persist(
      (set) => ({
        savedIds: [],
        hydrated: false,
        toggleSaved: (id) =>
          set(({ savedIds }) => ({
            savedIds: savedIds.includes(id)
              ? savedIds.filter((item) => item !== id)
              : [...savedIds, id],
          })),
      }),
      {
        name: "ankuaru-saved-listings",
        // Before the store, the key held the array of IDs itself.
        storage: browserStorage<Pick<SavedListingsState, "savedIds">>((raw) => {
          const value: unknown = raw ? JSON.parse(raw) : undefined;
          return Array.isArray(value) ? { savedIds: value as string[] } : undefined;
        }),
        partialize: ({ savedIds }) => ({ savedIds }),
        // Drops malformed entries and retired sample listings.
        merge: (persisted, current) => {
          const ids = (persisted as Partial<SavedListingsState> | undefined)?.savedIds;
          return {
            ...current,
            savedIds: Array.isArray(ids)
              ? ids.filter((id) => typeof id === "string" && !isDemoListingId(id))
              : current.savedIds,
          };
        },
        skipHydration: true,
        onRehydrateStorage: () => () => useSavedListingsStore.setState({ hydrated: true }),
      },
    ),
  ),
);
