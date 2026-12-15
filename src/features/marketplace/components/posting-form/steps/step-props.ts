import type { ListingDraft, ProductLine } from "@/features/marketplace/schemas/listing.schema";

export type StepProps = {
  draft: ListingDraft;
  setField: <K extends keyof ListingDraft>(key: K, value: ListingDraft[K]) => void;
  /** Sets a field of an added product (`index` into `draft.extraProducts`). */
  setProductField: <K extends keyof ProductLine>(
    index: number,
    key: K,
    value: ProductLine[K],
  ) => void;
  addProduct: () => void;
  /** Adds another grade of product `index` (0 is the first product). */
  addGrade?: (index: number) => void;
  removeProduct: (index: number) => void;
  /** The current step's problem, so its fields can be marked invalid. */
  error: string;
};

/** Sets one field of one product line. */
export type LineChange = <K extends keyof ProductLine>(key: K, value: ProductLine[K]) => void;
