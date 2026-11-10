import {
  findSavedSearch,
  useSavedSearchesStore,
} from "@/features/marketplace/stores/saved-searches-store";
import type { OfferSearch } from "@/features/marketplace/types/commodity";
import { useHydrated } from "@/shared/lib/persisted-store";

export type { SavedSearch } from "@/features/marketplace/stores/saved-searches-store";

export function useSavedSearches() {
  useHydrated(useSavedSearchesStore);
  const searches = useSavedSearchesStore((state) => state.searches);
  const saveSearch = useSavedSearchesStore((state) => state.saveSearch);
  const removeSearch = useSavedSearchesStore((state) => state.removeSearch);
  const findSaved = (filters: OfferSearch) => findSavedSearch(searches, filters);
  return { searches, findSaved, saveSearch, removeSearch };
}
