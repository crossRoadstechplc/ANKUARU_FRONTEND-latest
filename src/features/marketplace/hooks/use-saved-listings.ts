import { useCallback } from "react";

import { useSavedListingsStore } from "@/features/marketplace/stores/saved-listings-store";
import { token, track } from "@/shared/lib/analytics";
import { useHydrated } from "@/shared/lib/persisted-store";

export function useSavedListings() {
  useHydrated(useSavedListingsStore);
  const savedIds = useSavedListingsStore((state) => state.savedIds);
  const toggle = useSavedListingsStore((state) => state.toggleSaved);
  /** Saves or un-saves a listing; `categoryId`, when known, goes with the analytics event. */
  const toggleSaved = useCallback(
    (id: string, categoryId?: string) => {
      // Saved listings live only in this browser, so analytics is the only record of a save.
      const adding = !useSavedListingsStore.getState().savedIds.includes(id);
      toggle(id);
      if (adding) {
        const category = token(categoryId);
        track("add_to_wishlist", {
          item_category: category,
          items: [{ item_id: id, item_category: category }],
        });
      }
    },
    [toggle],
  );
  return { savedIds, toggleSaved };
}
