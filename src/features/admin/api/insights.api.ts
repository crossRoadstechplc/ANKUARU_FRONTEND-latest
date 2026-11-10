import { authorizedFetch } from "@/features/auth/api/auth.api";
import type { NewsStatistics } from "@/features/admin/api/content.api";
import { apiError } from "@/shared/api/client";

export type Period = 7 | 30 | 90 | 365;

export type Analytics = {
  days: Period;
  totals: {
    accounts: number;
    new_accounts: number;
    previous_new_accounts: number;
    verified_traders: number;
    live_listings: number;
    new_listings: number;
    previous_new_listings: number;
    /** Sell offers posted in the period, and in the period before. */
    new_offers: number;
    previous_new_offers: number;
    /** Buy requests (inquiry listings) posted in the period, and before. */
    new_requests: number;
    previous_new_requests: number;
    /** Detail-page views of listings posted in the period, and before. */
    views: number;
    previous_views: number;
    pending_review: number;
    new_inquiries: number;
    previous_new_inquiries: number;
    pending_kyc: number;
  };
  daily: { day: string; accounts: number; listings: number; inquiries: number }[];
  listings_by_category: { category: string; name: string; sell: number; buy: number }[];
  listings_by_status: { status: string; count: number }[];
  traders_by_role: { role: "buyer" | "seller" | "both"; count: number }[];
};

export type TrendWeek = {
  week: string;
  sell_posts: number;
  buy_posts: number;
  views: number;
  avg_sell_price: number | null;
  avg_buy_price: number | null;
  min_price: number | null;
  max_price: number | null;
};

export type ProductTrend = {
  category: string;
  product: string;
  name: string;
  unit: string | null;
  posts: number;
  sell_posts: number;
  buy_posts: number;
  views: number;
  avg_price: number | null;
  previous_avg_price: number | null;
  previous_posts: number;
};

export type Trends = {
  days: Period;
  currency: string;
  category: string | null;
  product: string | null;
  weekly: TrendWeek[];
  products: ProductTrend[];
  currencies: { currency: string; count: number }[];
  totals: {
    offers: number;
    previous_offers: number;
    requests: number;
    previous_requests: number;
    live: number;
    views: number;
  };
  regions: { region: string; posts: number }[];
  reference_prices: {
    category: string;
    product: string;
    price: number;
    currency: string;
    market: string;
    date: string;
  }[];
};

export type UserAnalytics = {
  days: Period;
  totals: { joined: number; previous_joined: number; verified: number; previous_verified: number };
  weekly: { week: string; buyers: number; sellers: number; traders: number; approved: number }[];
};

export type TrendFilters = {
  days: Period;
  category?: string | undefined;
  product?: string | undefined;
  currency?: string | undefined;
};

async function get<T>(path: string): Promise<T> {
  const response = await authorizedFetch(path);
  if (!response.ok) throw await apiError(response, "Admin request failed");
  return (await response.json()) as T;
}

export const fetchAnalytics = (days: Period) => get<Analytics>(`/api/admin/analytics?days=${days}`);
export const fetchUserAnalytics = (days: Period) =>
  get<UserAnalytics>(`/api/admin/analytics/users?days=${days}`);
export const fetchNewsAnalytics = (days: Period, postId?: string) => {
  const query = new URLSearchParams({ days: String(days) });
  if (postId) query.set("post_id", postId);
  return get<NewsStatistics>(`/api/admin/analytics/news?${query}`);
};

export function fetchTrends(filters: TrendFilters) {
  const query = new URLSearchParams({ days: String(filters.days) });
  if (filters.category) query.set("category", filters.category);
  if (filters.product) query.set("product", filters.product);
  if (filters.currency) query.set("currency", filters.currency);
  return get<Trends>(`/api/admin/trends?${query}`);
}
