import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import type { CategoryId } from "@/features/marketplace/types/commodity";
import { useHydrated } from "@/shared/lib/persisted-store";

import { createDemoData, type DemoOffer, type DemoPrice, type DemoProduct } from "./demo-data";
import { useDemoStore } from "./demo-store";

/** The demo store, read from this browser's saved copy once mounted. */
export function useDemo() {
  useHydrated(useDemoStore);
  return useDemoStore();
}

let statistics: Pick<ReturnType<typeof createDemoData>, "newsStats" | "signups"> | null = null;

/** Read-only demo statistics (news readership, sign-ups), generated once. */
export function demoStatistics() {
  statistics ??= (({ newsStats, signups }) => ({ newsStats, signups }))(createDemoData());
  return statistics;
}

export const PERIODS = [
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 180, label: "6 months" },
] as const;
export type PeriodDays = (typeof PERIODS)[number]["days"];

export { COMMODITY_SECTIONS } from "@/features/admin/lib/analytics";

export const categoryName = (id: string) => CATEGORIES.find((c) => c.id === id)?.name ?? id;

const DAY = 86_400_000;
const WEEK = 7 * DAY;

/** Monday of the week containing `time`, as YYYY-MM-DD. */
export function weekOf(time: number) {
  const date = new Date(time);
  const offset = (date.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - offset))
    .toISOString()
    .slice(0, 10);
}

/** Every week start from `days` ago to now, so empty weeks still show. */
export function weeksBack(days: number, now = Date.now()) {
  const weeks: string[] = [];
  for (let time = now - days * DAY; time <= now + WEEK; time += WEEK) {
    const week = weekOf(time);
    if (!weeks.includes(week) && Date.parse(week) <= now) weeks.push(week);
  }
  return weeks;
}

export const inPeriod = (iso: string, days: number, now = Date.now()) =>
  Date.parse(iso) >= now - days * DAY;
export const inPreviousPeriod = (iso: string, days: number, now = Date.now()) => {
  const time = Date.parse(iso);
  return time < now - days * DAY && time >= now - 2 * days * DAY;
};

/** Converts a price to ETB for comparing offers quoted in different currencies. */
export const toEtb = (price: number, currency: string) =>
  currency === "USD" ? price * 125 : price;

const average = (values: number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;

/** Weekly sell offers and buy inquiries posted. */
export function weeklyPosts(offers: DemoOffer[], days: number) {
  return weeksBack(days).map((week) => {
    const start = Date.parse(week);
    const inWeek = offers.filter((offer) => {
      const time = Date.parse(offer.createdAt);
      return time >= start && time < start + WEEK;
    });
    return {
      week,
      offers: inWeek.filter((offer) => offer.intent === "sell").length,
      inquiries: inWeek.filter((offer) => offer.intent === "buy").length,
      views: inWeek.reduce((sum, offer) => sum + offer.views, 0),
    };
  });
}

/** Weekly average asking price (in ETB) of sell offers and buy inquiries. */
export function weeklyOfferPrices(offers: DemoOffer[], days: number) {
  return weeksBack(days).map((week) => {
    const start = Date.parse(week);
    const priced = offers.filter((offer) => {
      const time = Date.parse(offer.createdAt);
      return offer.price != null && time >= start && time < start + WEEK;
    });
    const ask = (intent: "sell" | "buy") => {
      const value = average(
        priced.filter((offer) => offer.intent === intent).map((o) => toEtb(o.price!, o.currency)),
      );
      return value === null ? null : Math.round(value);
    };
    return { week, sell: ask("sell"), buy: ask("buy") };
  });
}

/** One product's market price over time. */
export function priceSeries(prices: DemoPrice[], productId: string, days: number) {
  return prices
    .filter((price) => price.productId === productId && inPeriod(price.date, days + 7))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((price) => ({ date: price.date, price: toEtb(price.price, price.currency) }));
}

/** The latest market price of a product and its change over the period. */
export function latestPrice(prices: DemoPrice[], productId: string, days: number) {
  const series = priceSeries(prices, productId, days);
  const last = series.at(-1)?.price ?? null;
  const first = series[0]?.price ?? null;
  return {
    price: last,
    change: last !== null && first ? Math.round(((last - first) / first) * 1000) / 10 : null,
  };
}

/** Per product: posts, views and average asking price in the period. */
export function productBreakdown(products: DemoProduct[], offers: DemoOffer[], days: number) {
  return products
    .map((product) => {
      const mine = offers.filter((offer) => offer.productId === product.id);
      const current = mine.filter((offer) => inPeriod(offer.createdAt, days));
      const previous = mine.filter((offer) => inPreviousPeriod(offer.createdAt, days));
      const ask = average(
        current.filter((o) => o.price != null).map((o) => toEtb(o.price!, o.currency)),
      );
      return {
        product,
        offers: current.filter((offer) => offer.intent === "sell").length,
        inquiries: current.filter((offer) => offer.intent === "buy").length,
        posts: current.length,
        previousPosts: previous.length,
        views: current.reduce((sum, offer) => sum + offer.views, 0),
        avgPrice: ask === null ? null : Math.round(ask),
      };
    })
    .sort((a, b) => b.posts - a.posts);
}

/** Posts per region in the period, busiest first. */
export function regionBreakdown(offers: DemoOffer[], days: number) {
  const counts = new Map<string, number>();
  for (const offer of offers)
    if (inPeriod(offer.createdAt, days))
      counts.set(offer.region, (counts.get(offer.region) ?? 0) + 1);
  return [...counts]
    .map(([region, posts]) => ({ region, posts }))
    .sort((a, b) => b.posts - a.posts);
}
