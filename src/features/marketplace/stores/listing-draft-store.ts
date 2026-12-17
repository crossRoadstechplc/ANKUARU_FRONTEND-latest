import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  EMPTY_LISTING_DRAFT,
  EMPTY_PRODUCT_LINE,
  MAX_PRODUCTS,
  withProductField,
  type ListingDraft,
  type ProductLine,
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
  /** Adds an empty product to a multi-product listing (up to MAX_PRODUCTS in all). */
  addProduct: () => void;
  /**
   * Adds another grade of a product: a copy of product `index` (0 is the first,
   * then the added ones) with its grade, quantity, price and description left to fill in.
   */
  addGrade: (index: number) => void;
  /** Sets one field of an added product (`index` into `extraProducts`). */
  setProductField: <K extends keyof ProductLine>(
    index: number,
    key: K,
    value: ProductLine[K],
  ) => void;
  /** Removes an added product. */
  removeProduct: (index: number) => void;
  /**
   * Drops the first `count` products, once they have been posted: the next one
   * becomes the first. Used when only part of a multi-product post went through.
   */
  dropPosted: (count: number) => void;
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
                ? withProductField(draft, "categoryId", value as ListingDraft["categoryId"])
                : { ...draft, [key]: value },
          })),
        addProduct: () =>
          set(({ draft }) =>
            draft.extraProducts.length + 1 >= MAX_PRODUCTS
              ? {}
              : {
                  draft: {
                    ...draft,
                    // A new product starts in the same category, the usual case.
                    extraProducts: [
                      ...draft.extraProducts,
                      { ...EMPTY_PRODUCT_LINE, categoryId: draft.categoryId },
                    ],
                  },
                },
          ),
        addGrade: (index) =>
          set(({ draft }) => {
            const source: ProductLine | undefined =
              index === 0 ? draft : draft.extraProducts[index - 1];
            if (!source || draft.extraProducts.length + 1 >= MAX_PRODUCTS) return {};
            const copy: ProductLine = {
              ...EMPTY_PRODUCT_LINE,
              categoryId: source.categoryId,
              productId: source.productId,
              region: source.region,
              process: source.process,
              transaction: source.transaction,
              quantityUnit: source.quantityUnit,
              availableFrom: source.availableFrom,
              expiresAt: source.expiresAt,
              // Each product's description is its own: the new grade starts empty.
            };
            const extras = [...draft.extraProducts];
            // Right after the product it copies, so grades of one product sit together.
            extras.splice(index, 0, copy);
            return { draft: { ...draft, extraProducts: extras } };
          }),
        setProductField: (index, key, value) =>
          set(({ draft }) => ({
            draft: {
              ...draft,
              extraProducts: draft.extraProducts.map((line, i) =>
                i === index ? withProductField(line, key, value) : line,
              ),
            },
          })),
        removeProduct: (index) =>
          set(({ draft }) => ({
            draft: {
              ...draft,
              extraProducts: draft.extraProducts.filter((_, i) => i !== index),
            },
          })),
        dropPosted: (count) =>
          set(({ draft }) => {
            const lines: ProductLine[] = [draft, ...draft.extraProducts].slice(count);
            const [first, ...rest] = lines;
            if (!first) return { draft: EMPTY_LISTING_DRAFT };
            const firstLine = Object.fromEntries(
              Object.keys(EMPTY_PRODUCT_LINE).map((key) => [key, first[key as keyof ProductLine]]),
            ) as ProductLine;
            return { draft: { ...draft, ...firstLine, extraProducts: rest } };
          }),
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
        merge: (persisted, current) => {
          const saved = (persisted as Partial<ListingDraftState> | undefined)?.draft;
          return {
            ...current,
            draft: {
              ...EMPTY_LISTING_DRAFT,
              ...saved,
              // Drafts saved before multi-product listings have no extra products.
              extraProducts: Array.isArray(saved?.extraProducts)
                ? saved.extraProducts.map((line) => ({ ...EMPTY_PRODUCT_LINE, ...line }))
                : [],
            },
          };
        },
        skipHydration: true,
        onRehydrateStorage: () => () => useListingDraftStore.setState({ hydrated: true }),
      },
    ),
  ),
);
