import { create } from "zustand";
import { persist } from "zustand/middleware";

import { serializeOfferSearch } from "@/features/marketplace/lib/market-post-filters";
import type { OfferSearch } from "@/features/marketplace/types/commodity";
import {
  browserStorage,
  registerPersistedStore,
  type Hydratable,
} from "@/shared/lib/persisted-store";

export type SavedSearch = {
  id: string;
  label: string;
  /** Serialized URL params, so a saved search opens exactly like a shared link. */
  params: Record<string, string>;
  savedAt: string;
};

type SavedSearchesState = Hydratable & {
  searches: SavedSearch[];
  saveSearch: (filters: OfferSearch, label: string) => void;
  removeSearch: (id: string) => void;
};

function searchKey(params: Record<string, string>): string {
  return JSON.stringify(Object.entries(params).sort(([a], [b]) => a.localeCompare(b)));
}

/** The saved search with exactly these filters, if any. */
export function findSavedSearch(searches: SavedSearch[], filters: OfferSearch) {
  const key = searchKey(serializeOfferSearch(filters));
  return searches.find((item) => searchKey(item.params) === key);
}

function isSavedSearch(item: unknown): item is SavedSearch {
  return (
    typeof item === "object" &&
    item !== null &&
    typeof (item as SavedSearch).id === "string" &&
    typeof (item as SavedSearch).label === "string" &&
    typeof (item as SavedSearch).params === "object"
  );
}

export const useSavedSearchesStore = registerPersistedStore(
  create<SavedSearchesState>()(
    persist(
      (set, get) => ({
        searches: [],
        hydrated: false,
        saveSearch: (filters, label) => {
          if (findSavedSearch(get().searches, filters)) return;
          set(({ searches }) => ({
            searches: [
              {
                id: `search_${Date.now().toString(36)}`,
                label,
                params: serializeOfferSearch(filters),
                savedAt: new Date().toISOString(),
              },
              ...searches,
            ],
          }));
        },
        removeSearch: (id) =>
          set(({ searches }) => ({ searches: searches.filter((item) => item.id !== id) })),
      }),
      {
        name: "ankuaru-saved-searches",
        // Before the store, the key held the array of searches itself.
        storage: browserStorage<Pick<SavedSearchesState, "searches">>((raw) => {
          const value: unknown = raw ? JSON.parse(raw) : undefined;
          return Array.isArray(value) ? { searches: value as SavedSearch[] } : undefined;
        }),
        partialize: ({ searches }) => ({ searches }),
        merge: (persisted, current) => {
          const searches = (persisted as Partial<SavedSearchesState> | undefined)?.searches;
          return {
            ...current,
            searches: Array.isArray(searches) ? searches.filter(isSavedSearch) : current.searches,
          };
        },
        skipHydration: true,
        onRehydrateStorage: () => () => useSavedSearchesStore.setState({ hydrated: true }),
      },
    ),
  ),
);
