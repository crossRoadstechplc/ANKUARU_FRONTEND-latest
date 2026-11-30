import { z } from "zod";

import type { CreateListingInput } from "@/features/marketplace/api/marketplace.api";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import type {
  CategoryId,
  CoffeeGrade,
  CoffeeProcess,
  CoffeeRegion,
  CoffeeTransaction,
  PostIntent,
} from "@/features/marketplace/types/commodity";
import { optionalText } from "@/shared/lib/validation";

/**
 * Units a listing's quantity can be given in. The API stores quantity as one
 * text, e.g. "500 Quintal"; the marketplace reads the number and unit back
 * from it to sort by quantity.
 */
export const QUANTITY_UNITS = ["Quintal", "MT", "kg", "Bag", "FCL", "Piece"] as const;
export type QuantityUnit = (typeof QUANTITY_UNITS)[number];

/** The posting form's values; selects use "" for "nothing chosen yet". */
export type ListingDraft = {
  intent: PostIntent | "";
  categoryId: CategoryId | "";
  productId: string;
  region: CoffeeRegion | "";
  grade: CoffeeGrade | "";
  process: CoffeeProcess | "";
  transaction: CoffeeTransaction | "";
  /** The amount only, e.g. "500"; the unit is `quantityUnit`. */
  quantity: string;
  quantityUnit: QuantityUnit;
  priceAmount: string;
  priceOnRequest: boolean;
  availableFrom: string;
  description: string;
  imageUrl: string;
};

export const EMPTY_LISTING_DRAFT: ListingDraft = {
  intent: "",
  categoryId: "",
  productId: "",
  region: "",
  grade: "",
  process: "",
  transaction: "",
  quantity: "",
  quantityUnit: "Quintal",
  priceAmount: "",
  priceOnRequest: false,
  availableFrom: "",
  description: "",
  imageUrl: "",
};

export const LISTING_STEPS = ["Type", "Product", "Details", "Review"] as const;

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function isWebLink(value: string) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

const categoryIds = new Set<string>(CATEGORIES.map((category) => category.id));

/** Rules match the API's, so the form catches what the API would refuse. */
export const listingDraftSchema = z.object({
  intent: z.enum(["buy", "sell"], { message: "Choose Buy or Sell to continue." }),
  categoryId: z.custom<CategoryId>((value) => categoryIds.has(value as string), {
    message: "Choose a category.",
  }),
  productId: z.string().min(1, "Choose a product."),
  region: z.string(),
  grade: z.string(),
  process: z.string(),
  transaction: z.string(),
  quantity: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || (Number.isFinite(Number(value)) && Number(value) > 0),
      "Enter the quantity as a number greater than 0.",
    ),
  quantityUnit: z.enum(QUANTITY_UNITS, { message: "Choose a unit." }),
  priceOnRequest: z.boolean(),
  priceAmount: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || (Number.isFinite(Number(value)) && Number(value) >= 0),
      "Enter a price of 0 or more.",
    ),
  availableFrom: z
    .string()
    .refine((value) => value === "" || isCalendarDate(value), "Enter a valid date."),
  description: optionalText(),
  imageUrl: z
    .string()
    .trim()
    .max(4000, "Use at most 4000 characters.")
    .refine(
      (value) => value === "" || isWebLink(value),
      "Use a full image link starting with https://.",
    ),
});

/** The fields each step checks before moving on. */
export const LISTING_STEP_FIELDS: (keyof ListingDraft)[][] = [
  ["intent"],
  ["categoryId", "productId", "quantity", "quantityUnit"],
  ["priceAmount", "availableFrom", "description"],
  ["imageUrl"],
];

/** The first problem among `fields`, or null when they are all valid. */
export function listingDraftError(draft: ListingDraft, fields?: (keyof ListingDraft)[]) {
  const result = listingDraftSchema.safeParse(draft);
  if (result.success) return null;
  const issue = result.error.issues.find(
    (item) => !fields || fields.includes(item.path[0] as keyof ListingDraft),
  );
  return issue?.message ?? null;
}

/** The API request for a draft that passed `listingDraftSchema`. */
export function toCreateListingInput(draft: ListingDraft): CreateListingInput {
  const valid = listingDraftSchema.parse(draft);
  const isCoffee = valid.categoryId === "coffee";
  const input: CreateListingInput = {
    intent: valid.intent,
    category: valid.categoryId,
    product: valid.productId,
    price_amount:
      valid.priceOnRequest || valid.priceAmount === "" ? null : Number(valid.priceAmount),
    price_currency: "USD",
  };
  if (valid.quantity) input.quantity = formatQuantity(valid.quantity, valid.quantityUnit);
  if (isCoffee && valid.region) input.region = valid.region;
  if (isCoffee && valid.grade) input.grade = valid.grade;
  if (isCoffee && valid.process) input.process = valid.process;
  if (isCoffee && valid.transaction) input.transaction_type = valid.transaction;
  if (valid.availableFrom) input.available_from = valid.availableFrom;
  if (valid.description) input.description = valid.description;
  if (valid.imageUrl) input.image_url = valid.imageUrl;
  return input;
}

/** "500" and "Quintal" → "500 Quintal", the form the API stores. */
export function formatQuantity(amount: string, unit: string) {
  const value = amount.trim();
  return value ? `${value} ${unit}` : "";
}
