import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { fetchTrends, type Period } from "@/features/admin/api/insights.api";
import {
  ChartCard,
  formatDay,
  formatMoney,
  formatNumber,
  KpiTile,
  TimeLineChart,
  VIZ,
} from "@/features/admin/components/charts/charts";
import { Segmented } from "@/features/admin/components/charts/dashboard-charts";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { ANALYTICS_PERIODS, COMMODITY_SECTIONS } from "@/features/admin/lib/analytics";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import { FormAlert } from "@/features/auth/components/form-alert";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { queryKeys } from "@/shared/api/query-keys";

const POST_SERIES = [
  { key: "offers", label: "Offers (sell)", color: VIZ[0] },
  { key: "inquiries", label: "Inquiries (buy)", color: VIZ[1] },
];
const PRICE_SERIES = [
  { key: "sell", label: "Avg. offer price", color: VIZ[0] },
  { key: "buy", label: "Avg. inquiry price", color: VIZ[1] },
];

/** One commodity's offers, inquiries, prices and products from the analytics API. */
export function CommodityAnalyticsPage({ section }: { section: string }) {
  const entry = COMMODITY_SECTIONS.find((item) => item.slug === section);
  const [days, setDays] = useState<Period>(90);
  const [selectedCurrency, setSelectedCurrency] = useState<string>();
  const trends = useQuery({
    queryKey: queryKeys.admin.trends({
      days,
      category: entry?.categoryId,
      currency: selectedCurrency,
    }),
    queryFn: () =>
      fetchTrends({
        days,
        ...(entry ? { category: entry.categoryId } : {}),
        ...(selectedCurrency ? { currency: selectedCurrency } : {}),
      }),
    enabled: Boolean(entry),
  });

  if (!entry) {
    return (
      <AdminPageHeader
        title="Commodity not found"
        description="Choose a commodity from the Analytics menu."
      />
    );
  }

  const commodityName =
    CATEGORIES.find((category) => category.id === entry.categoryId)?.name ?? entry.categoryId;
  const data = trends.data;
  const currency = selectedCurrency ?? data?.currency ?? "USD";
  const weeklyPosts =
    data?.weekly.map((row) => ({
      week: row.week,
      offers: row.sell_posts,
      inquiries: row.buy_posts,
    })) ?? [];
  const weeklyPrices =
    data?.weekly.map((row) => ({
      week: row.week,
      sell: row.avg_sell_price,
      buy: row.avg_buy_price,
    })) ?? [];
  const referencePrices = new Map(
    (data?.reference_prices ?? []).map((price) => [price.product, price]),
  );

  return (
    <>
      <AdminPageHeader
        title={`Analytics · ${entry.label === commodityName ? commodityName : `${entry.label}: ${commodityName}`}`}
        description={`Offers, inquiries and prices for ${commodityName.toLowerCase()}.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              label="Period"
              value={days}
              onChange={setDays}
              options={ANALYTICS_PERIODS.map(({ days: period, label }) => ({
                value: period,
                label,
              }))}
            />
            {data && data.currencies.length > 0 && (
              <label className="flex items-center gap-2 text-xs font-medium text-t-muted">
                Price currency
                <select
                  aria-label="Price currency"
                  value={currency}
                  onChange={(event) => setSelectedCurrency(event.target.value)}
                  className="h-9 rounded-lg border border-t-border bg-t-surface px-2 text-sm text-t-ink"
                >
                  {data.currencies.map(({ currency: option }) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        }
      />
      {trends.isError ? (
        <div role="region" aria-label="Analytics error" className="space-y-3">
          <FormAlert message={`Analytics could not be loaded: ${trends.error.message}`} />
          <button
            type="button"
            className="text-sm font-semibold text-t-primary hover:underline"
            onClick={() => void trends.refetch()}
          >
            Retry analytics
          </button>
        </div>
      ) : !data ? (
        <div
          role="status"
          aria-label="Loading analytics"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {[0, 1, 2, 3].map((tile) => (
            <Skeleton key={tile} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <section
            aria-label="Headline figures"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <KpiTile
              label="Sell offers posted"
              value={data.totals.offers}
              previous={data.totals.previous_offers}
            />
            <KpiTile
              label="Buy requests posted"
              value={data.totals.requests}
              previous={data.totals.previous_requests}
            />
            <KpiTile
              label="Listing views"
              value={data.totals.views}
              hint="Views of listings in this period"
            />
            <KpiTile label="Live listings" value={data.totals.live} hint="Active right now" />
          </section>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <ChartCard
              title="Posts per week"
              series={POST_SERIES}
              rows={weeklyPosts}
              columns={[
                { label: "Week of", value: (row) => formatDay(row.week) },
                { label: "Sell offers", value: (row) => row.offers, align: "right" },
                { label: "Buy requests", value: (row) => row.inquiries, align: "right" },
              ]}
            >
              <TimeLineChart data={weeklyPosts} x="week" series={POST_SERIES} />
            </ChartCard>
            <ChartCard
              title="Asking prices per week"
              description={`Average listing prices in ${data.currency}; currencies are not converted.`}
              series={PRICE_SERIES}
              rows={weeklyPrices}
              columns={[
                { label: "Week of", value: (row) => formatDay(row.week) },
                {
                  label: "Offer price",
                  value: (row) => (row.sell === null ? "—" : formatMoney(row.sell, data.currency)),
                  align: "right",
                },
                {
                  label: "Inquiry price",
                  value: (row) => (row.buy === null ? "—" : formatMoney(row.buy, data.currency)),
                  align: "right",
                },
              ]}
            >
              <TimeLineChart
                data={weeklyPrices}
                x="week"
                series={PRICE_SERIES}
                format={(value) => formatMoney(value, data.currency)}
              />
            </ChartCard>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
            <section className="rounded-xl border border-t-border bg-t-surface">
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
                <h2 className="text-sm font-semibold text-t-ink">Products</h2>
                <Link
                  to="/admin/products/prices"
                  className="text-xs font-semibold text-t-primary hover:underline"
                >
                  Update market prices
                </Link>
              </div>
              {data.products.length === 0 ? (
                <p className="p-5 text-sm text-t-muted">No listings in this period.</p>
              ) : (
                <div className="overflow-x-auto p-5 pt-3">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="text-[11px] uppercase tracking-wide text-t-muted">
                        <th className="pb-2 font-medium">Product</th>
                        <th className="pb-2 text-right font-medium">Offers</th>
                        <th className="pb-2 text-right font-medium">Inquiries</th>
                        <th className="pb-2 text-right font-medium">Avg. asking</th>
                        <th className="pb-2 text-right font-medium">Market price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-t-border">
                      {data.products.map((row) => {
                        const market = referencePrices.get(row.product);
                        return (
                          <tr key={row.product}>
                            <td className="py-2">
                              <span className="font-medium text-t-ink">{row.name}</span>
                              {row.unit && (
                                <span className="ml-1.5 text-xs text-t-muted">per {row.unit}</span>
                              )}
                            </td>
                            <td className="py-2 text-right tabular-nums">{row.sell_posts}</td>
                            <td className="py-2 text-right tabular-nums">{row.buy_posts}</td>
                            <td className="py-2 text-right tabular-nums">
                              {row.avg_price === null
                                ? "—"
                                : formatMoney(row.avg_price, data.currency)}
                            </td>
                            <td className="py-2 text-right tabular-nums">
                              {market ? (
                                <span title={`${market.market} · ${formatDay(market.date)}`}>
                                  {formatMoney(market.price, market.currency)}
                                  <span className="ml-1 text-xs text-t-muted">{market.market}</span>
                                </span>
                              ) : (
                                "—"
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            <section className="rounded-xl border border-t-border bg-t-surface">
              <h2 className="px-5 pt-4 text-sm font-semibold text-t-ink">Where posts come from</h2>
              {data.regions.length === 0 ? (
                <p className="p-5 text-sm text-t-muted">No posts in this period.</p>
              ) : (
                <ul className="space-y-2 p-5 pt-3">
                  {data.regions.slice(0, 6).map((row) => (
                    <li key={row.region} className="text-sm">
                      <div className="flex justify-between gap-2">
                        <span>{row.region}</span>
                        <span className="tabular-nums text-t-muted">{formatNumber(row.posts)}</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-t-bg" aria-hidden>
                        <div
                          className="h-1.5 rounded-full"
                          style={{
                            width: `${(row.posts / (data.regions[0]?.posts ?? 1)) * 100}%`,
                            background: VIZ[0],
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
