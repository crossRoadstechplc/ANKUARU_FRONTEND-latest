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
import { messageRef } from "@/shared/i18n/translate";
import { maxChars, optionalText } from "@/shared/lib/validation";
import { unitLabel } from "@/features/marketplace/lib/commodity-labels";

/**
 * Units a listing's quantity can be given in. The API stores quantity as one
 * text, e.g. "500 Quintal"; the marketplace reads the number and unit back
 * from it to sort by quantity.
 */
export const QUANTITY_UNITS = ["Quintal", "MT", "kg", "Bag", "FCL", "Piece"] as const;
export type QuantityUnit = (typeof QUANTITY_UNITS)[number];

/** Currencies a listing can be priced in; quotations and offers use the listing's, with no conversion. */
export const PRICE_CURRENCIES = ["ETB", "USD"] as const;
export type PriceCurrency = (typeof PRICE_CURRENCIES)[number];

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
  /** Per unit of `quantityUnit`. */
  priceCurrency: PriceCurrency;
  priceOnRequest: boolean;
  availableFrom: string;
  /** The last day the post shows on the market ("2026-12-31"), chosen by the trader. */
  expiresAt: string;
  description: string;
  imageUrl: string;
  /**
   * More products posted with this one (a multi-product listing). The fields
   * above are the first product; each line here becomes its own listing sharing
   * the side and photo; each has its own price, availability and description.
   */
  extraProducts: ProductLine[];
};

/** The fields that belong to one product of a multi-product listing. */
export const PRODUCT_LINE_FIELDS = [
  "categoryId",
  "productId",
  "region",
  "grade",
  "process",
  "transaction",
  "quantity",
  "quantityUnit",
  "priceAmount",
  "priceCurrency",
  "priceOnRequest",
  "availableFrom",
  "expiresAt",
  "description",
] as const satisfies readonly (keyof ListingDraft)[];

export type ProductLine = Pick<ListingDraft, (typeof PRODUCT_LINE_FIELDS)[number]>;

/** At most this many products in one post. */
export const MAX_PRODUCTS = 10;

export const EMPTY_PRODUCT_LINE: ProductLine = {
  categoryId: "",
  productId: "",
  region: "",
  grade: "",
  process: "",
  transaction: "",
  quantity: "",
  quantityUnit: "Quintal",
  priceAmount: "",
  priceCurrency: "ETB",
  priceOnRequest: false,
  availableFrom: "",
  expiresAt: "",
  description: "",
};

/** A product line with a new category: its product and coffee details start over. */
export function withProductField<L extends ProductLine, K extends keyof ProductLine>(
  line: L,
  key: K,
  value: ProductLine[K],
): L {
  return key === "categoryId"
    ? {
        ...line,
        categoryId: value as ProductLine["categoryId"],
        productId: "",
        region: "",
        grade: "",
        process: "",
        transaction: "",
      }
    : { ...line, [key]: value };
}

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
  priceCurrency: "ETB",
  priceOnRequest: false,
  availableFrom: "",
  expiresAt: "",
  description: "",
  imageUrl: "",
  extraProducts: [],
};

export const LISTING_STEPS = ["Type", "Product", "Review"] as const;

/** How close a listing's deadline must be for the trader to be asked if it is still available. */
export const ENDING_SOON_DAYS = 7;

/** Whole days from today until `date` ("2026-12-20"): 0 is today, negative has passed. */
export function daysUntil(date: string, now = new Date()) {
  return Math.round(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${todayKey(now)}T00:00:00Z`)) / 86_400_000,
  );
}

/** Whether an open listing's deadline is today or within ENDING_SOON_DAYS. */
export function endsSoon(expiresAt: string | null | undefined, now = new Date()) {
  if (!expiresAt) return false;
  const days = daysUntil(expiresAt, now);
  return days >= 0 && days <= ENDING_SOON_DAYS;
}

/** Listings a trader still has out: live on the market or waiting for review. */
export const OPEN_LISTING_STATUSES: readonly string[] = [
  "Active",
  "Closing Soon",
  "Pending Review",
];

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Today on the trader's calendar as "2026-11-19". */
export function todayKey(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** The furthest ahead a post may expire; matches the API. */
export const MAX_EXPIRY_DAYS = 365;

/** The last day a post may be set to expire. */
export function latestExpiryKey(now = new Date()) {
  const date = new Date(now);
  date.setDate(date.getDate() + MAX_EXPIRY_DAYS);
  return todayKey(date);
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
  intent: z.enum(["buy", "sell"], { message: "validation.chooseIntent" }),
  categoryId: z.custom<CategoryId>((value) => categoryIds.has(value as string), {
    message: "validation.chooseCategory",
  }),
  productId: z.string().min(1, "validation.chooseProduct"),
  region: z.string(),
  grade: z.string(),
  process: z.string(),
  transaction: z.string(),
  quantity: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || (Number.isFinite(Number(value)) && Number(value) > 0),
      "validation.quantityPositive",
    ),
  quantityUnit: z.enum(QUANTITY_UNITS, { message: "validation.chooseUnit" }),
  priceOnRequest: z.boolean(),
  priceCurrency: z.enum(PRICE_CURRENCIES).default("ETB"),
  priceAmount: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || (Number.isFinite(Number(value)) && Number(value) >= 0),
      "validation.priceNonNegative",
    ),
  availableFrom: z
    .string()
    .refine((value) => value === "" || isCalendarDate(value), "validation.dateInvalid"),
  expiresAt: z
    .string()
    .default("")
    .refine((value) => value !== "", "validation.expiryRequired")
    .refine((value) => isCalendarDate(value), "validation.dateInvalid")
    .refine((value) => value >= todayKey(), "validation.expiryPast")
    .refine((value) => value <= latestExpiryKey(), "validation.expiryTooFar"),
  description: optionalText(),
  imageUrl: z
    .string()
    .trim()
    .max(4000, maxChars(4000))
    .refine(
      (value) => value === "" || isWebLink(value),
      "validation.imageLink",
    ),
});

/** The fields each step checks before moving on. */
export const LISTING_STEP_FIELDS: (keyof ListingDraft)[][] = [
  ["intent"],
  [
    "categoryId",
    "productId",
    "quantity",
    "quantityUnit",
    "priceAmount",
    "availableFrom",
    "expiresAt",
    "description",
  ],
  ["imageUrl"],
];

/** Every product in the draft as a full single-product draft: the first, then the extras. */
export function draftItems(draft: ListingDraft): ListingDraft[] {
  return [
    draft,
    ...(draft.extraProducts ?? []).map((line) => ({ ...draft, ...line, extraProducts: [] })),
  ];
}

const lineFields = new Set<string>(PRODUCT_LINE_FIELDS);

/**
 * The first problem among `fields`, or null when they are all valid. With more
 * than one product, a product's problem says which product it is.
 */
/** Which product (1-based) a `listingDraftError` message is about, or null when it is not about one. */
export function listingErrorProduct(error: string): number | null {
  const prefix = `${messageRef("validation.productProblem", {}).split("{")[0]}`;
  if (!error.startsWith(prefix)) return null;
  try {
    const vars = JSON.parse(error.slice(prefix.length)) as { index?: unknown };
    return typeof vars.index === "number" ? vars.index : null;
  } catch {
    return null;
  }
}

export function listingDraftError(draft: ListingDraft, fields?: (keyof ListingDraft)[]) {
  const items = draftItems(draft);
  for (const [index, item] of items.entries()) {
    const result = listingDraftSchema.safeParse(item);
    if (result.success) continue;
    const issue = result.error.issues.find((entry) => {
      const field = entry.path[0] as keyof ListingDraft;
      // The shared fields are checked once, on the first product.
      if (index > 0 && !lineFields.has(field)) return false;
      return !fields || fields.includes(field);
    });
    if (!issue) continue;
    const field = issue.path[0] as string;
    return items.length > 1 && lineFields.has(field)
      ? messageRef("validation.productProblem", { index: index + 1, problem: issue.message })
      : issue.message;
  }
  if (!fields || fields.includes("productId")) {
    return missingGradeError(items) ?? duplicateProductError(items);
  }
  return null;
}

/**
 * A problem when the same coffee is posted more than once (e.g. through "Add
 * more grade") and one of them has no grade: the grade is what tells them apart.
 */
function missingGradeError(items: ListingDraft[]) {
  const counts = new Map<string, number>();
  const keyOf = (item: ListingDraft) => `${item.categoryId}|${item.productId}`;
  for (const item of items) {
    if (item.categoryId !== "coffee" || !item.productId) continue;
    counts.set(keyOf(item), (counts.get(keyOf(item)) ?? 0) + 1);
  }
  for (const [index, item] of items.entries()) {
    if (item.categoryId !== "coffee" || !item.productId || item.grade) continue;
    if ((counts.get(keyOf(item)) ?? 0) > 1) {
      return messageRef("validation.productProblem", {
        index: index + 1,
        problem: "validation.gradeRequired",
      });
    }
  }
  return null;
}

/** The details that tell two products of one post apart, e.g. two grades of one coffee. */
const IDENTITY_FIELDS = [
  "categoryId",
  "productId",
  "grade",
  "region",
  "process",
  "transaction",
] as const;

/** A problem when two products of the post are the same, so it is not listed twice. */
function duplicateProductError(items: ListingDraft[]) {
  const seen = new Map<string, number>();
  for (const [index, item] of items.entries()) {
    if (!item.productId) continue;
    const key = IDENTITY_FIELDS.map((field) => item[field]).join("|");
    const first = seen.get(key);
    if (first !== undefined) {
      return messageRef("validation.duplicateProduct", { first: first + 1, second: index + 1 });
    }
    seen.set(key, index);
  }
  return null;
}

/** One API request per product, for a draft that passed `listingDraftError`. */
export function toCreateListingInputs(draft: ListingDraft): CreateListingInput[] {
  return draftItems(draft).map(toCreateListingInput);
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
    price_currency: valid.priceCurrency,
  };
  if (valid.quantity) input.quantity = formatQuantity(valid.quantity, valid.quantityUnit);
  if (isCoffee && valid.region) input.region = valid.region;
  if (isCoffee && valid.grade) input.grade = valid.grade;
  if (isCoffee && valid.process) input.process = valid.process;
  if (isCoffee && valid.transaction) input.transaction_type = valid.transaction;
  if (valid.availableFrom) input.available_from = valid.availableFrom;
  input.expires_at = valid.expiresAt;
  if (valid.description) input.description = valid.description;
  if (valid.imageUrl) input.image_url = valid.imageUrl;
  return input;
}

/** "500" and "Quintal" → "500 Quintal", the form the API stores. */
export function formatQuantity(amount: string, unit: string) {
  const value = amount.trim();
  return value ? `${value} ${unitLabel(unit)}` : "";
}
