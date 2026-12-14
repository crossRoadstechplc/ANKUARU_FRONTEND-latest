import {
  COFFEE_PROCESSES,
  COFFEE_REGIONS,
  COFFEE_TRANSACTIONS,
  displayOrNA,
  getCategory,
  localName,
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
import {
  dateFormat,
  formatNumber,
  isMessageKey,
  numberFormat,
  relativeTimeFormat,
  translate,
} from "@/shared/i18n/translate";

export { displayOrNA };

export function intentLabel(intent: PostIntent): string {
  const row = POST_INTENTS.find((i) => i.id === intent);
  return row ? localName(row) : intent;
}

export function categoryLabel(categoryId: MarketPost["categoryId"]): string {
  const cat = getCategory(categoryId);
  return cat ? localName(cat) : categoryId;
}

export function productLabel(post: Pick<MarketPost, "productName" | "productNameAm">): string {
  return localName({ name: post.productName, nameAm: post.productNameAm });
}

export function regionLabel(region?: CoffeeRegion): string {
  if (!region) return translate("market.na");
  const row = COFFEE_REGIONS.find((r) => r.id === region);
  return row ? translate(row.key) : region;
}

export function gradeLabel(grade?: CoffeeGrade): string {
  return displayOrNA(grade);
}

export function processLabel(process?: CoffeeProcess): string {
  if (!process) return translate("market.na");
  const row = COFFEE_PROCESSES.find((p) => p.id === process);
  return row ? localName(row) : process;
}

export function transactionLabel(transaction?: CoffeeTransaction): string {
  if (!transaction) return translate("market.na");
  const row = COFFEE_TRANSACTIONS.find((t) => t.id === transaction);
  return row ? localName(row) : transaction;
}

const postedAtFormat = dateFormat({
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const postedDateFormat = dateFormat({ day: "numeric", month: "short", year: "numeric" });
const availableDateFormat = dateFormat({ day: "2-digit", month: "short", year: "numeric" });

export function formatPostedAt(iso: string): string {
  try {
    return postedAtFormat.format(new Date(iso));
  } catch {
    return iso;
  }
}

/** "12 Nov 2026": a date without the time, e.g. when a listing is available from. */
export function formatAvailableDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return availableDateFormat.format(date);
}

/** "12 Nov 2026": the posting date for cards and lists, where the time would be clutter. */
export function formatPostedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return postedDateFormat.format(date);
}

const RELATIVE = relativeTimeFormat({ numeric: "auto" });

/** "2 hours ago", "yesterday", "3 weeks ago". */
export function formatPostedAgo(iso: string, now = Date.now()): string {
  const minutes = Math.round((new Date(iso).getTime() - now) / 60_000);
  if (Number.isNaN(minutes)) return "";
  if (minutes > -1) return translate("common.justNow");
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
    return numberFormat({ style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${formatNumber(amount)}`;
  }
}

/** A quantity unit ("Quintal", "MT", "kg"…) in the interface language. */
export function unitLabel(unit: string): string {
  const key = `common.unit.${unit.toLowerCase()}`;
  return isMessageKey(key) ? translate(key) : unit;
}

export function formatPrice(amount?: number | null, unit?: string, currency?: string): string {
  if (amount == null || Number.isNaN(amount)) return translate("card.priceOnRequest");
  const formatted = formatMoney(amount, currency);
  return unit ? `${formatted} / ${unitLabel(unit)}` : formatted;
}

export function formatQuantity(post: {
  quantity?: string;
  quantityValue?: number;
  quantityUnit?: string;
}): string {
  if (post.quantityValue != null && post.quantityUnit) {
    return translate("market.quantityAvailable", {
      amount: formatNumber(post.quantityValue),
      unit: unitLabel(post.quantityUnit),
    });
  }
  return displayOrNA(post.quantity);
}

export function gradeDisplay(grade?: string): string {
  if (!grade) return translate("market.na");
  if (grade === "NG" || grade === "UG") return grade;
  return translate("market.grade", { grade });
}
