import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  EMPTY_LISTING_DRAFT,
  type ListingDraft,
} from "@/features/marketplace/schemas/listing.schema";
import {
  browserStorage,
  registerPersistedStore,
  type Hydratable,
} from "@/shared/lib/persisted-store";

type ListingDraftState = Hydratable & {
  draft: ListingDraft;
  /** Sets one field; a new category clears the product and its properties. */
  setField: <K extends keyof ListingDraft>(key: K, value: ListingDraft[K]) => void;
  /** Starts the draft on this side unless the trader already chose one. */
  preferIntent: (intent: ListingDraft["intent"]) => void;
  /** Empties the draft and removes it from this device. */
  reset: () => void;
};

/** The listing being written on this device, kept until it is published. */
export const useListingDraftStore = registerPersistedStore(
  create<ListingDraftState>()(
    persist(
      (set) => ({
        draft: EMPTY_LISTING_DRAFT,
        hydrated: false,
        setField: (key, value) =>
          set(({ draft }) => ({
            draft:
              key === "categoryId"
                ? {
                    ...draft,
                    categoryId: value as ListingDraft["categoryId"],
                    productId: "",
                    region: "",
                    grade: "",
                    process: "",
                    transaction: "",
                  }
                : { ...draft, [key]: value },
          })),
        preferIntent: (intent) =>
          set(({ draft }) => (draft.intent ? {} : { draft: { ...draft, intent } })),
        reset: () => {
          set({ draft: EMPTY_LISTING_DRAFT });
          useListingDraftStore.persist.clearStorage();
        },
      }),
      {
        name: "ankuaru-ioi-draft",
        // Before the store, the key held the draft object itself.
        storage: browserStorage<Pick<ListingDraftState, "draft">>((raw) =>
          raw ? { draft: JSON.parse(raw) as ListingDraft } : undefined,
        ),
        partialize: ({ draft }) => ({ draft }),
        merge: (persisted, current) => ({
          ...current,
          draft: {
            ...EMPTY_LISTING_DRAFT,
            ...(persisted as Partial<ListingDraftState> | undefined)?.draft,
          },
        }),
        skipHydration: true,
        onRehydrateStorage: () => () => useListingDraftStore.setState({ hydrated: true }),
      },
    ),
  ),
);
