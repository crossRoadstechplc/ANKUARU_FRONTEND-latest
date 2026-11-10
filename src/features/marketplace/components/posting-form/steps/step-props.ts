import type { ListingDraft } from "@/features/marketplace/schemas/listing.schema";

export type StepProps = {
  draft: ListingDraft;
  setField: <K extends keyof ListingDraft>(key: K, value: ListingDraft[K]) => void;
  /** The current step's problem, so its fields can be marked invalid. */
  error: string;
};
