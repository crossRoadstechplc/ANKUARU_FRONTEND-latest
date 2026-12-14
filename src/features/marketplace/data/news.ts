import { DEMO_DATA_ENABLED } from "@/shared/lib/demo-mode";
import { demoMarketInsights, demoNewsItems } from "@/shared/data/demo";
import { dateFormat, isMessageKey, translate } from "@/shared/i18n/translate";

export type NewsCategory = "Market" | "Origins" | "Platform" | "Export" | "Policy";

/** A news topic in the interface language (unknown topics from the API show as sent). */
export function newsCategoryLabel(category: string): string {
  const key = `news.cat.${category}`;
  return isMessageKey(key) ? translate(key) : category;
}

export type NewsItem = {
  id: string;
  title: string;
  /** Amharic headline, shown alongside the English one. */
  titleAm?: string;
  /** Period the item covers, e.g. "From October 13 to 19/2026". */
  period?: string;
  /** The same period in the Ethiopian calendar, in Amharic. */
  periodAm?: string;
  summary: string;
  /** Full story content for posts published through admin content management. */
  body?: string;
  category: NewsCategory;
  publishedAt: string;
  source: string;
  imageUrl?: string;
  featured?: boolean;
  href?: string;
  /** Tender region / delivery location, or event venue. */
  location?: string | null;
  /** Tender volume, e.g. "500 MT". */
  quantity?: string | null;
  deadlineAt?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  /** How to apply or register. */
  contact?: string | null;
  linkUrl?: string | null;
};

/** Trading guides featured on the homepage. */
export const marketInsights: NewsItem[] = DEMO_DATA_ENABLED ? demoMarketInsights : [];

/** News appears here when published. */
export const newsItems: NewsItem[] = DEMO_DATA_ENABLED ? demoNewsItems : [];

export const newsCategories: Array<NewsCategory | "All"> = [
  "All",
  "Market",
  "Origins",
  "Platform",
  "Export",
  "Policy",
];

export function formatNewsDate(iso: string): string {
  try {
    return dateFormat({
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
