import { useSavedListingsStore } from "@/features/marketplace/stores/saved-listings-store";
import { useHydrated } from "@/shared/lib/persisted-store";

export function useSavedListings() {
  useHydrated(useSavedListingsStore);
  const savedIds = useSavedListingsStore((state) => state.savedIds);
  const toggleSaved = useSavedListingsStore((state) => state.toggleSaved);
  return { savedIds, toggleSaved };
}
