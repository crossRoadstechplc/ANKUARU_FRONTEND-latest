import type { NewsItem } from "@/features/marketplace/data/news";

export type ContentFilters = {
  search: string;
  category: string;
  source: string;
  publishedFrom: string;
  publishedTo: string;
  featuredOnly: boolean;
  sort: "newest" | "oldest";
};

export const defaultContentFilters: ContentFilters = {
  search: "",
  category: "",
  source: "",
  publishedFrom: "",
  publishedTo: "",
  featuredOnly: false,
  sort: "newest",
};

export function filterContent(items: NewsItem[], filters: ContentFilters): NewsItem[] {
  const term = filters.search.trim().toLowerCase();
  const from = filters.publishedFrom
    ? new Date(`${filters.publishedFrom}T00:00:00`).getTime()
    : -Infinity;
  // Include the entire end date in the reader's local timezone.
  const end = filters.publishedTo ? new Date(`${filters.publishedTo}T00:00:00`) : null;
  end?.setDate(end.getDate() + 1);
  const to = end?.getTime() ?? Infinity;

  return items
    .filter((item) => {
      const published = new Date(item.publishedAt).getTime();
      return (
        (!term ||
          `${item.title} ${item.summary} ${item.source} ${item.category}`
            .toLowerCase()
            .includes(term)) &&
        (!filters.category || item.category === filters.category) &&
        (!filters.source || item.source === filters.source) &&
        (!filters.featuredOnly || item.featured === true) &&
        published >= from &&
        published < to
      );
    })
    .sort((a, b) => {
      const difference = new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      return filters.sort === "oldest" ? -difference : difference;
    });
}
