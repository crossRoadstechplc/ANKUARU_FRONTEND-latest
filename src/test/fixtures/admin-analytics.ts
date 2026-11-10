import type { Analytics, Period, Trends } from "@/features/admin/api/insights.api";

export function analyticsFixture(days: Period = 90): Analytics {
  return {
    days,
    totals: {
      accounts: 27,
      new_accounts: 12,
      previous_new_accounts: 6,
      verified_traders: 9,
      live_listings: 40,
      new_listings: 21,
      previous_new_listings: 10,
      new_offers: 14,
      previous_new_offers: 7,
      new_requests: 7,
      previous_new_requests: 3,
      views: 1234,
      previous_views: 617,
      pending_review: 2,
      new_inquiries: 99,
      previous_new_inquiries: 80,
      pending_kyc: 1,
    },
    daily: [{ day: "2026-11-09", accounts: 12, listings: 21, inquiries: 99 }],
    listings_by_category: [{ category: "custom-crop", name: "Custom crop", sell: 14, buy: 7 }],
    listings_by_status: [
      { status: "Active", count: 40 },
      { status: "Closing Soon", count: 2 },
    ],
    traders_by_role: [],
  };
}

export function trendsFixture(days: Period = 90): Trends {
  return {
    days,
    currency: "USD",
    category: null,
    product: null,
    weekly: [
      {
        week: "2026-11-09",
        sell_posts: 14,
        buy_posts: 7,
        views: 1234,
        avg_sell_price: 5.33,
        avg_buy_price: null,
        min_price: 5,
        max_price: 7,
      },
    ],
    totals: {
      offers: 14,
      previous_offers: 7,
      requests: 7,
      previous_requests: 3,
      live: 42,
      views: 1234,
    },
    regions: [{ region: "Addis Ababa", posts: 8 }],
    products: [
      {
        category: "custom-crop",
        product: "crop",
        name: "Backend crop",
        unit: null,
        posts: 21,
        sell_posts: 14,
        buy_posts: 7,
        views: 1234,
        avg_price: 5.33,
        previous_avg_price: 4,
        previous_posts: 10,
      },
    ],
    currencies: [{ currency: "USD", count: 21 }],
    reference_prices: [],
  };
}
