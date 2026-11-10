import { create } from "zustand";

/** More columns than this stop fitting side by side. */
export const MAX_COMPARE = 4;

type CompareState = {
  ids: string[];
  /** Adds or removes a listing; adding past the limit does nothing. */
  toggle: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
};

/**
 * Listings picked for side-by-side comparison. Kept for the visit only, so it
 * survives opening a listing and coming back, but not a reload.
 */
export const useCompareStore = create<CompareState>()((set) => ({
  ids: [],
  toggle: (id) =>
    set(({ ids }) =>
      ids.includes(id)
        ? { ids: ids.filter((item) => item !== id) }
        : ids.length < MAX_COMPARE
          ? { ids: [...ids, id] }
          : { ids },
    ),
  remove: (id) => set(({ ids }) => ({ ids: ids.filter((item) => item !== id) })),
  clear: () => set({ ids: [] }),
}));
