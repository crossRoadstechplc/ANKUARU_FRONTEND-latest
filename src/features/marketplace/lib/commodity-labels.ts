import {
  bilingual,
  COFFEE_PROCESSES,
  COFFEE_REGIONS,
  COFFEE_TRANSACTIONS,
  displayOrNA,
  getCategory,
  POST_INTENTS,
} from "@/features/marketplace/data/commodity-taxonomy";
import type {
  CoffeeGrade,
  CoffeeProcess,
  CoffeeRegion,
  CoffeeTransaction,
  MarketPost,
  PostIntent,
} from "@/features/marketplace/types/commodity";

export { displayOrNA };

export function intentLabel(intent: PostIntent): string {
  const row = POST_INTENTS.find((i) => i.id === intent);
  return row ? bilingual(row.name, row.nameAm) : intent;
}

export function categoryLabel(categoryId: MarketPost["categoryId"]): string {
  const cat = getCategory(categoryId);
  return cat ? bilingual(cat.name, cat.nameAm) : categoryId;
}

export function productLabel(post: Pick<MarketPost, "productName" | "productNameAm">): string {
  return bilingual(post.productName, post.productNameAm);
}

export function regionLabel(region?: CoffeeRegion): string {
  if (!region) return "N/A";
  return COFFEE_REGIONS.find((r) => r.id === region)?.name ?? region;
}

export function gradeLabel(grade?: CoffeeGrade): string {
  return displayOrNA(grade);
}

export function processLabel(process?: CoffeeProcess): string {
  if (!process) return "N/A";
  const row = COFFEE_PROCESSES.find((p) => p.id === process);
  return row ? bilingual(row.name, row.nameAm) : process;
}

export function transactionLabel(transaction?: CoffeeTransaction): string {
  if (!transaction) return "N/A";
  const row = COFFEE_TRANSACTIONS.find((t) => t.id === transaction);
  return row ? bilingual(row.name, row.nameAm) : transaction;
}

export function formatPostedAt(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/** "12 Nov 2026": the posting date for cards and lists, where the time would be clutter. */
export function formatPostedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

const RELATIVE = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** "2 hours ago", "yesterday", "3 weeks ago". */
export function formatPostedAgo(iso: string, now = Date.now()): string {
  const minutes = Math.round((new Date(iso).getTime() - now) / 60_000);
  if (Number.isNaN(minutes)) return "";
  if (minutes > -1) return "just now";
  if (minutes > -60) return RELATIVE.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours > -24) return RELATIVE.format(hours, "hour");
  const days = Math.round(hours / 24);
  if (days > -7) return RELATIVE.format(days, "day");
  if (days > -30) return RELATIVE.format(Math.round(days / 7), "week");
  return RELATIVE.format(Math.round(days / 30), "month");
}

export function isNewListing(iso: string, now = Date.now()): boolean {
  const age = now - new Date(iso).getTime();
  return age >= 0 && age < 48 * 60 * 60 * 1000;
}

/** "$4,200" or "ETB 4,200"; listings may carry any currency code the API accepted. */
export function formatMoney(amount: number, currency = "USD"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${new Intl.NumberFormat("en-US").format(amount)}`;
  }
}

export function formatPrice(amount?: number | null, unit?: string, currency?: string): string {
  if (amount == null || Number.isNaN(amount)) return "Price on request";
  const formatted = formatMoney(amount, currency);
  return unit ? `${formatted} / ${unit}` : formatted;
}

export function formatQuantity(post: {
  quantity?: string;
  quantityValue?: number;
  quantityUnit?: string;
}): string {
  if (post.quantityValue != null && post.quantityUnit) {
    return `${post.quantityValue} ${post.quantityUnit} available`;
  }
  return displayOrNA(post.quantity);
}

export function gradeDisplay(grade?: string): string {
  if (!grade) return "N/A";
  if (grade === "NG" || grade === "UG") return grade;
  return `Grade ${grade}`;
}
