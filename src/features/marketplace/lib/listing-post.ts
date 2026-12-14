import type { ListingRecord } from "@/features/marketplace/api/marketplace.api";
import {
  CATEGORIES,
  COFFEE_GRADES,
  COFFEE_PROCESSES,
  COFFEE_REGIONS,
  COFFEE_TRANSACTIONS,
  getProductsForCategory,
} from "@/features/marketplace/data/commodity-taxonomy";
import type {
  CategoryId,
  CoffeeGrade,
  CoffeeProcess,
  CoffeeRegion,
  CoffeeTransaction,
  MarketPost,
  PostStatus,
} from "@/features/marketplace/types/commodity";

const POST_STATUSES: PostStatus[] = ["Active", "Closing Soon", "Expired", "Closed"];

/** Matches a stored value to an option by id or by name, ignoring case. */
function optionId<T extends string>(
  options: readonly { id: T; name: string }[],
  value: string | null,
): T | undefined {
  const wanted = value?.trim().toLowerCase();
  if (!wanted) return undefined;
  return options.find((o) => o.id === wanted || o.name.toLowerCase() === wanted)?.id;
}

/** Telegram imports write grades as "G1"; the web form writes "1". */
function gradeOf(value: string | null): CoffeeGrade | undefined {
  const grade = value
    ?.trim()
    .toUpperCase()
    .replace(/^G(?:RADE)?\s*-?\s*/, "");
  return COFFEE_GRADES.find((g) => g === grade);
}

/** "480 Quintal" → 480 quintal, so quantity sorting can compare units. */
function quantityParts(quantity: string | null) {
  const match = /^([\d,]+(?:\.\d+)?)\s*([A-Za-z]+)\b/.exec(quantity?.trim() ?? "");
  if (!match) return {};
  const value = Number(match[1]!.replaceAll(",", ""));
  return Number.isFinite(value) ? { quantityValue: value, quantityUnit: match[2]! } : {};
}

/**
 * Adapts an API listing to the marketplace's display shape. Returns null for a
 * non-legacy unverified owner or a category the marketplace cannot filter or label.
 */
export function listingToPost(listing: ListingRecord): MarketPost | null {
  if (!listing.owner_verified && listing.source !== "legacy-ankuaru") return null;
  const category = CATEGORIES.find((c) => c.id === listing.category);
  if (!category) return null;
  const categoryId: CategoryId = category.id;
  // Older imports name the product "Export Coffee / ኤክስፖርት ቡና": English, then Amharic.
  const [english = listing.product, amharic] = listing.product.split(" / ").map((part) => part.trim());
  const wanted = english.toLowerCase();
  const product = getProductsForCategory(categoryId).find(
    (p) => p.id === wanted || p.name.toLowerCase() === wanted,
  );

  const post: MarketPost = {
    id: listing.id,
    reference: listing.reference,
    intent: listing.intent,
    categoryId,
    productId: product?.id ?? listing.product,
    productName: listing.product_name?.split(" / ")[0]?.trim() || product?.name || english,
    priceAmount: listing.price_amount,
    priceCurrency: listing.price_currency,
    publisherType: listing.intent === "buy" ? "buyer" : "seller",
    displayName: listing.owner_name ?? "ANKUARU trader",
    phoneVerified: false,
    verifiedSupplier: listing.owner_verified,
    postedAt: listing.created_at,
    status: POST_STATUSES.find((s) => s === listing.status) ?? "Closed",
    ...quantityParts(listing.quantity),
  };
  if (product?.nameAm) post.productNameAm = product.nameAm;
  else if (amharic) post.productNameAm = amharic;
  if (listing.quantity) post.quantity = listing.quantity;
  if (listing.available_from) post.availableFrom = listing.available_from;
  if (listing.description) post.description = listing.description;
  if (listing.image_url) post.imageUrl = listing.image_url;
  if (categoryId === "coffee") {
    const region: CoffeeRegion | undefined = optionId(COFFEE_REGIONS, listing.region);
    const grade = gradeOf(listing.grade);
    const process: CoffeeProcess | undefined = optionId(COFFEE_PROCESSES, listing.process);
    const transaction: CoffeeTransaction | undefined = optionId(
      COFFEE_TRANSACTIONS,
      listing.transaction_type,
    );
    if (region) post.region = region;
    if (grade) post.grade = grade;
    if (process) post.process = process;
    if (transaction) post.transaction = transaction;
  }
  return post;
}
