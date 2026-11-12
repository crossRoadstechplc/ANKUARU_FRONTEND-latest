import type { NewsItem } from "@/features/marketplace/data/news";
import { eventStatus, tenderStatus } from "@/features/marketplace/lib/content-details";

export type ContentKind = "tenders" | "events";

/** Status tabs: tenders are open / closing soon / closed; events upcoming / this week / past. */
export type ContentStatusFilter = "all" | "active" | "soon" | "closed";

export type ContentFilters = {
  search: string;
  status: ContentStatusFilter;
  category: string;
  source: string;
  publishedFrom: string;
  publishedTo: string;
  featuredOnly: boolean;
  /** "relevant" = soonest deadline / start first, closed and past last. */
  sort: "relevant" | "newest" | "oldest";
};

export const defaultContentFilters: ContentFilters = {
  search: "",
  status: "all",
  category: "",
  source: "",
  publishedFrom: "",
  publishedTo: "",
  featuredOnly: false,
  sort: "relevant",
};

/** Filters shown in the side panel (search, status and sort live in the toolbar). */
export const panelFilterKeys = [
  "category",
  "source",
  "publishedFrom",
  "publishedTo",
  "featuredOnly",
] as const satisfies readonly (keyof ContentFilters)[];

export function activePanelFilterCount(filters: ContentFilters): number {
  return panelFilterKeys.filter((key) => filters[key] !== defaultContentFilters[key]).length;
}

const WEEK = 7 * 86_400_000;

/** The date that matters to readers: a tender's deadline or an event's start. */
export function keyDate(item: NewsItem, kind: ContentKind): number | null {
  const value = kind === "tenders" ? item.deadlineAt : item.startsAt;
  const time = value ? new Date(value).getTime() : NaN;
  return Number.isNaN(time) ? null : time;
}

/** Which status tabs an item belongs to; undated items count as active. */
export function matchesStatus(
  item: NewsItem,
  kind: ContentKind,
  status: ContentStatusFilter,
  now = Date.now(),
): boolean {
  if (status === "all") return true;
  const current =
    kind === "tenders"
      ? tenderStatus(item.deadlineAt, now)
      : eventStatus(item.startsAt, item.endsAt, now);
  const closed = current?.tone === "closed";
  if (status === "closed") return closed;
  if (closed) return false;
  if (status === "active") return true;
  // "soon": closing within a week, or starting within a week (or already running).
  const date = keyDate(item, kind);
  return date !== null && date - now <= WEEK;
}

export function statusCounts(items: NewsItem[], kind: ContentKind, now = Date.now()) {
  return {
    all: items.length,
    active: items.filter((item) => matchesStatus(item, kind, "active", now)).length,
    soon: items.filter((item) => matchesStatus(item, kind, "soon", now)).length,
    closed: items.filter((item) => matchesStatus(item, kind, "closed", now)).length,
  } satisfies Record<ContentStatusFilter, number>;
}

export function filterContent(
  items: NewsItem[],
  filters: ContentFilters,
  kind: ContentKind,
  now = Date.now(),
): NewsItem[] {
  const term = filters.search.trim().toLowerCase();
  const from = filters.publishedFrom
    ? new Date(`${filters.publishedFrom}T00:00:00`).getTime()
    : -Infinity;
  // Include the entire end date in the reader's local timezone.
  const end = filters.publishedTo ? new Date(`${filters.publishedTo}T00:00:00`) : null;
  end?.setDate(end.getDate() + 1);
  const to = end?.getTime() ?? Infinity;
  const published = (item: NewsItem) => new Date(item.publishedAt).getTime();

  const filtered = items.filter((item) => {
    const time = published(item);
    return (
      (!term ||
        [item.title, item.summary, item.source, item.category, item.location, item.quantity]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(term)) &&
      matchesStatus(item, kind, filters.status, now) &&
      (!filters.category || item.category === filters.category) &&
      (!filters.source || item.source === filters.source) &&
      (!filters.featuredOnly || item.featured === true) &&
      time >= from &&
      time < to
    );
  });

  if (filters.sort !== "relevant") {
    return filtered.sort((a, b) => {
      const difference = published(b) - published(a);
      return filters.sort === "oldest" ? -difference : difference;
    });
  }

  // Active items with a date, soonest first; then undated (newest posted); then closed, most recent first.
  const rank = (item: NewsItem) => {
    if (matchesStatus(item, kind, "closed", now)) return 2;
    return keyDate(item, kind) === null ? 1 : 0;
  };
  return filtered.sort((a, b) => {
    const byRank = rank(a) - rank(b);
    if (byRank) return byRank;
    const da = keyDate(a, kind);
    const db = keyDate(b, kind);
    if (rank(a) === 0 && da !== null && db !== null) return da - db;
    if (rank(a) === 2 && da !== null && db !== null) return db - da;
    return published(b) - published(a);
  });
}
