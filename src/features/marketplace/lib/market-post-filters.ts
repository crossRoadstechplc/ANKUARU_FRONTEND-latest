import { ALL_PRODUCTS, localName } from "@/features/marketplace/data/commodity-taxonomy";
import {
  categoryLabel,
  gradeDisplay,
  processLabel,
  regionLabel,
  transactionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import { translate } from "@/shared/i18n/translate";
import type {
  MarketPost,
  OfferSearch,
  OfferSort,
  PostStatus,
} from "@/features/marketplace/types/commodity";

export {
  DEFAULT_OFFER_SEARCH,
  parseOfferSearch,
} from "@/features/marketplace/schemas/search-params.schema";

/** Serialize OfferSearch to URL-friendly params (omit defaults). */
export function serializeOfferSearch(filters: OfferSearch): Record<string, string> {
  const out: Record<string, string> = {};
  const entries: [string, string | undefined][] = [
    ["intent", filters.intent === "all" ? undefined : filters.intent],
    ["category", filters.category === "all" ? undefined : filters.category],
    ["product", filters.product === "all" ? undefined : filters.product],
    ["region", filters.region === "all" ? undefined : filters.region],
    ["grade", filters.grade === "all" ? undefined : filters.grade],
    ["process", filters.process === "all" ? undefined : filters.process],
    ["transaction", filters.transaction === "all" ? undefined : filters.transaction],
    ["quantity", filters.quantity?.trim() || undefined],
    ["qtyMin", filters.qtyMin?.trim() || undefined],
    ["qtyMax", filters.qtyMax?.trim() || undefined],
    ["status", !filters.status || filters.status === "active-only" ? undefined : filters.status],
    ["q", filters.q?.trim() || undefined],
    ["priceMax", filters.priceMax?.trim() || undefined],
    ["verified", filters.verified === "yes" ? "yes" : undefined],
    ["ready", filters.ready === "yes" ? "yes" : undefined],
  ];

  for (const [key, value] of entries) {
    if (value) out[key] = value;
  }
  return out;
}

export function isReadyToShip(post: MarketPost, now = Date.now()): boolean {
  return !!post.availableFrom && new Date(post.availableFrom).getTime() <= now;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
}

function searchWords(value: string): string[] {
  return value.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

/** Levenshtein distance, giving up once it exceeds `max`. */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + cost);
      rowMin = Math.min(rowMin, row[j]!);
    }
    if (rowMin > max) return max + 1;
    prev = row;
  }
  return prev[b.length]!;
}

/**
 * Matches the whole query as a substring, or else every query word against the
 * listing, allowing small typos ("yirgachefe" → "Yirgacheffe") on longer words.
 */
export function matchesSearch(haystack: string, query: string): boolean {
  const text = normalizeText(haystack);
  const q = normalizeText(query.trim());
  if (!q || text.includes(q)) return true;
  const words = searchWords(text);
  return searchWords(q).every((token) => {
    if (text.includes(token)) return true;
    if (token.length < 4) return false;
    const max = token.length >= 8 ? 2 : 1;
    return words.some(
      (word) =>
        editDistance(token, word, max) <= max ||
        (word.length > token.length &&
          editDistance(token, word.slice(0, token.length), max) <= max),
    );
  });
}

export function filterMarketPosts(posts: MarketPost[], filters: OfferSearch): MarketPost[] {
  const q = filters.q?.trim() ?? "";
  const qty = filters.quantity?.trim().toLowerCase() ?? "";
  const priceMax = filters.priceMax ? Number(filters.priceMax) : null;
  const qtyMin = kgBound(filters.qtyMin);
  const qtyMax = kgBound(filters.qtyMax);

  return posts
    .filter((post) => {
      if (filters.intent && filters.intent !== "all" && post.intent !== filters.intent) {
        return false;
      }
      if (filters.category && filters.category !== "all" && post.categoryId !== filters.category) {
        return false;
      }
      if (filters.product && filters.product !== "all" && post.productId !== filters.product) {
        return false;
      }
      if (filters.region && filters.region !== "all" && post.region !== filters.region) {
        return false;
      }
      if (filters.grade && filters.grade !== "all" && post.grade !== filters.grade) {
        return false;
      }
      if (filters.process && filters.process !== "all" && post.process !== filters.process) {
        return false;
      }
      if (
        filters.transaction &&
        filters.transaction !== "all" &&
        post.transaction !== filters.transaction
      ) {
        return false;
      }
      if (filters.status === "active-only") {
        if (post.status !== "Active" && post.status !== "Closing Soon") return false;
      } else if (
        filters.status &&
        filters.status !== "all" &&
        post.status !== (filters.status as PostStatus)
      ) {
        return false;
      }
      if (filters.verified === "yes" && !post.verifiedSupplier) {
        return false;
      }
      if (filters.ready === "yes" && !isReadyToShip(post)) {
        return false;
      }
      if (
        priceMax != null &&
        !Number.isNaN(priceMax) &&
        (post.priceAmount == null || post.priceAmount > priceMax)
      ) {
        return false;
      }
      if (qty && !(post.quantity ?? "").toLowerCase().includes(qty)) {
        return false;
      }
      if (qtyMin != null || qtyMax != null) {
        // Listings without a measurable quantity cannot satisfy a range.
        const kg = quantityInKg(post);
        if (kg == null || (qtyMin != null && kg < qtyMin) || (qtyMax != null && kg > qtyMax)) {
          return false;
        }
      }
      if (!q) return true;

      const haystack = [
        post.reference,
        post.productName,
        post.productNameAm,
        post.description,
        post.displayName,
        post.region,
        post.region && regionLabel(post.region),
        post.grade,
        post.grade && gradeDisplay(post.grade),
        post.process,
        post.quantity,
        post.categoryId,
      ]
        .filter(Boolean)
        .join(" ");

      return matchesSearch(haystack, q);
    })
    .sort((a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime());
}

/** A typed kg bound, or null when blank or not a number. */
function kgBound(value?: string): number | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed.replace(/,/g, ""));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/** The listing's quantity in kilograms, or null when it has no number and unit. */
export function quantityInKg(post: MarketPost): number | null {
  const mt = quantityInMT(post);
  return mt < 0 ? null : mt * 1000;
}

function quantityInMT(post: MarketPost): number {
  if (post.quantityValue == null) return -1;
  const unit = post.quantityUnit?.toLowerCase();
  if (unit === "kg") return post.quantityValue / 1000;
  if (unit === "quintal" || unit === "qt") return post.quantityValue / 10;
  return post.quantityValue;
}

/** Sorts a filtered (newest-first) list. Listings without a price go last on price sorts. */
export function sortMarketPosts(posts: MarketPost[], sort: OfferSort): MarketPost[] {
  const sorted = [...posts];
  switch (sort) {
    case "oldest":
      return sorted.reverse();
    case "closing":
      return sorted.sort(
        (a, b) => Number(b.status === "Closing Soon") - Number(a.status === "Closing Soon"),
      );
    case "price-asc":
    case "price-desc": {
      const dir = sort === "price-asc" ? 1 : -1;
      return sorted.sort((a, b) => {
        if (a.priceAmount == null) return b.priceAmount == null ? 0 : 1;
        if (b.priceAmount == null) return -1;
        return (a.priceAmount - b.priceAmount) * dir;
      });
    }
    case "quantity":
      return sorted.sort((a, b) => quantityInMT(b) - quantityInMT(a));
    default:
      return sorted;
  }
}

export function countActiveFilters(filters: OfferSearch): number {
  return [
    filters.intent !== "all",
    filters.category !== "all",
    filters.product !== "all",
    filters.region !== "all",
    filters.grade !== "all",
    filters.process !== "all",
    filters.transaction !== "all",
    !!filters.quantity?.trim(),
    !!filters.qtyMin?.trim(),
    !!filters.qtyMax?.trim(),
    !!filters.status && filters.status !== "active-only",
    !!filters.q?.trim(),
    !!filters.priceMax?.trim(),
    filters.verified === "yes",
    filters.ready === "yes",
  ].filter(Boolean).length;
}

export type FilterChip = {
  key: keyof OfferSearch;
  label: string;
};

export function offerFilterChips(filters: OfferSearch): FilterChip[] {
  const chips: FilterChip[] = [];
  if (filters.intent && filters.intent !== "all") {
    chips.push({
      key: "intent",
      label: translate(filters.intent === "buy" ? "common.buy" : "common.sell"),
    });
  }
  if (filters.category && filters.category !== "all") {
    chips.push({ key: "category", label: categoryLabel(filters.category) });
  }
  if (filters.product && filters.product !== "all") {
    const product = ALL_PRODUCTS.find((p) => p.id === filters.product);
    chips.push({ key: "product", label: product ? localName(product) : filters.product });
  }
  if (filters.region && filters.region !== "all") {
    chips.push({ key: "region", label: regionLabel(filters.region) });
  }
  if (filters.grade && filters.grade !== "all") {
    chips.push({ key: "grade", label: gradeDisplay(filters.grade) });
  }
  if (filters.process && filters.process !== "all") {
    chips.push({ key: "process", label: processLabel(filters.process) });
  }
  if (filters.transaction && filters.transaction !== "all") {
    chips.push({ key: "transaction", label: transactionLabel(filters.transaction) });
  }
  if (filters.priceMax?.trim()) {
    chips.push({ key: "priceMax", label: translate("chip.under", { amount: filters.priceMax }) });
  }
  if (filters.quantity?.trim()) {
    chips.push({ key: "quantity", label: translate("chip.quantity", { value: filters.quantity.trim() }) });
  }
  if (filters.qtyMin?.trim()) {
    chips.push({ key: "qtyMin", label: translate("chip.min", { value: filters.qtyMin.trim() }) });
  }
  if (filters.qtyMax?.trim()) {
    chips.push({ key: "qtyMax", label: translate("chip.max", { value: filters.qtyMax.trim() }) });
  }
  if (filters.status && filters.status !== "active-only") {
    chips.push({
      key: "status",
      label: translate(filters.status === "all" ? "chip.allStatuses" : `status.${filters.status}`),
    });
  }
  if (filters.verified === "yes") {
    chips.push({ key: "verified", label: translate("card.verified") });
  }
  if (filters.ready === "yes") {
    chips.push({ key: "ready", label: translate("chip.readyToShip") });
  }
  if (filters.q?.trim()) {
    chips.push({ key: "q", label: `“${filters.q.trim()}”` });
  }
  return chips;
}

/** The filters with one filter switched back to its default. */
export function withoutFilter(filters: OfferSearch, key: keyof OfferSearch): OfferSearch {
  const next = { ...filters };
  if (key === "category") {
    next.category = "all";
    next.product = "all";
  } else if (key === "verified" || key === "ready" || key === "intent") next[key] = "all";
  else if (
    key === "priceMax" ||
    key === "quantity" ||
    key === "qtyMin" ||
    key === "qtyMax" ||
    key === "q"
  )
    next[key] = "";
  else if (key === "status") next.status = "active-only";
  else if (key === "sort" || key === "page") return next;
  else (next as Record<string, unknown>)[key] = "all";
  return next;
}

export type RelaxSuggestion = {
  key: keyof OfferSearch;
  label: string;
  /** Listings shown once this filter is removed. */
  count: number;
};

/**
 * For a search with no results: the single filters whose removal would bring
 * listings back, most results first.
 */
export function relaxSuggestions(
  posts: MarketPost[],
  filters: OfferSearch,
  limit = 3,
): RelaxSuggestion[] {
  return offerFilterChips(filters)
    .map((chip) => ({
      key: chip.key,
      label:
        chip.key === "intent"
          ? `Only ${chip.label === "BUY" ? "buy requests" : "sell offers"}`
          : chip.label,
      count: filterMarketPosts(posts, withoutFilter(filters, chip.key)).length,
    }))
    .filter((suggestion) => suggestion.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}
