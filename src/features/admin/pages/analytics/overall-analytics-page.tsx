import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import {
  fetchAnalytics,
  fetchTrends,
  type Analytics,
  type Period,
  type Trends,
} from "@/features/admin/api/insights.api";
import {
  ChartCard,
  formatDay,
  formatMoney,
  formatNumber,
  KpiTile,
  SeriesBarChart,
  TimeLineChart,
  VIZ,
} from "@/features/admin/components/charts/charts";
import { Segmented } from "@/features/admin/components/charts/dashboard-charts";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { COMMODITY_SECTIONS, ANALYTICS_PERIODS } from "@/features/admin/lib/analytics";
import { FormAlert } from "@/features/auth/components/form-alert";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { queryKeys } from "@/shared/api/query-keys";

const POST_SERIES = [
  { key: "offers", label: "Offers (sell)", color: VIZ[0] },
  { key: "inquiries", label: "Inquiries (buy)", color: VIZ[1] },
];

/** Marketplace activity across every commodity, from the admin analytics API. */
export function OverallAnalyticsPage() {
  const [days, setDays] = useState<Period>(90);
  const analytics = useQuery({
    queryKey: queryKeys.admin.analytics(days),
    queryFn: () => fetchAnalytics(days),
  });
  const trends = useQuery({
    queryKey: queryKeys.admin.trends({ days }),
    queryFn: () => fetchTrends({ days }),
  });

  return (
    <>
      <AdminPageHeader
        title="Analytics · Overall"
        description="Offers, inquiries and interest across every commodity."
        actions={
          <Segmented
            label="Period"
            value={days}
            onChange={setDays}
            options={ANALYTICS_PERIODS.map(({ days: period, label }) => ({
              value: period,
              label,
            }))}
          />
        }
      />
      {analytics.isError || trends.isError ? (
        <div role="region" aria-label="Analytics error" className="space-y-3">
          <FormAlert
            message={`Analytics could not be loaded: ${(analytics.error ?? trends.error)?.message}`}
          />
          <button
            type="button"
            className="text-sm font-semibold text-t-primary hover:underline"
            onClick={() => {
              void analytics.refetch();
              void trends.refetch();
            }}
          >
            Retry analytics
          </button>
        </div>
      ) : !analytics.data || !trends.data ? (
        <div
          role="status"
          aria-label="Loading analytics"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
        >
          {[0, 1, 2, 3, 4].map((tile) => (
            <Skeleton key={tile} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <OverallFigures analytics={analytics.data} trends={trends.data} days={days} />
      )}
    </>
  );
}

function OverallFigures({
  analytics,
  trends,
  days,
}: {
  analytics: Analytics;
  trends: Trends;
  days: Period;
}) {
  const { totals, listings_by_category: categories } = analytics;
  const weekly = trends.weekly.map((row) => ({
    week: row.week,
    offers: row.sell_posts,
    inquiries: row.buy_posts,
  }));
  const byCategory = categories.map((row) => ({
    category: row.category,
    name: row.name,
    offers: row.sell,
    inquiries: row.buy,
  }));

  return (
    <>
      <section aria-label="Headline figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiTile
          label="Sell offers posted"
          value={totals.new_offers}
          previous={totals.previous_new_offers}
        />
        <KpiTile
          label="Buy requests posted"
          value={totals.new_requests}
          previous={totals.previous_new_requests}
        />
        <KpiTile label="Offer views" value={totals.views} previous={totals.previous_views} />
        <KpiTile label="Live listings" value={totals.live_listings} hint="Active right now" />
        <KpiTile
          label="Awaiting approval"
          value={totals.pending_review}
          hint="In the review queue"
        />
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <ChartCard
          title="Posts per week"
          description="New sell offers and buy requests"
          series={POST_SERIES}
          rows={weekly}
          columns={[
            { label: "Week of", value: (row) => formatDay(row.week) },
            { label: "Sell offers", value: (row) => row.offers, align: "right" },
            { label: "Buy requests", value: (row) => row.inquiries, align: "right" },
          ]}
        >
          <TimeLineChart data={weekly} x="week" series={POST_SERIES} />
        </ChartCard>
        <ChartCard
          title="Posts by commodity"
          description={`Last ${days} days`}
          series={POST_SERIES}
          rows={byCategory}
          columns={[
            { label: "Commodity", value: (row) => row.name },
            { label: "Sell offers", value: (row) => row.offers, align: "right" },
            { label: "Buy requests", value: (row) => row.inquiries, align: "right" },
          ]}
        >
          <SeriesBarChart
            data={byCategory}
            x="name"
            series={POST_SERIES}
            stacked
            xFormat={(name) => name.split(" ")[0] ?? name}
          />
        </ChartCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section className="rounded-xl border border-t-border bg-t-surface">
          <h2 className="px-5 pt-4 text-sm font-semibold text-t-ink">Most active products</h2>
          <div className="overflow-x-auto p-5 pt-3">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="text-[11px] uppercase tracking-wide text-t-muted">
                  <th className="pb-2 font-medium">Product</th>
                  <th className="pb-2 font-medium">Commodity</th>
                  <th className="pb-2 text-right font-medium">Posts</th>
                  <th className="pb-2 text-right font-medium">Views</th>
                  <th className="pb-2 text-right font-medium">Avg. asking price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-t-border">
                {trends.products.slice(0, 8).map((row) => {
                  const category = categories.find((item) => item.category === row.category);
                  return (
                    <tr key={`${row.category}:${row.product}`}>
                      <td className="py-2 font-medium text-t-ink">{row.name}</td>
                      <td className="py-2 text-t-muted">
                        <Link
                          to="/admin/analytics/$section"
                          params={{
                            section:
                              COMMODITY_SECTIONS.find((item) => item.categoryId === row.category)
                                ?.slug ?? "coffee",
                          }}
                          className="hover:text-t-primary hover:underline"
                        >
                          {category?.name ?? row.category}
                        </Link>
                      </td>
                      <td className="py-2 text-right tabular-nums">{row.posts}</td>
                      <td className="py-2 text-right tabular-nums">{formatNumber(row.views)}</td>
                      <td className="py-2 text-right tabular-nums">
                        {row.avg_price === null
                          ? "—"
                          : `${formatMoney(row.avg_price, trends.currency)}${row.unit ? ` / ${row.unit}` : ""}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {trends.products.length === 0 && (
              <p className="pt-4 text-sm text-t-muted">No listings yet.</p>
            )}
          </div>
        </section>
        <section className="rounded-xl border border-t-border bg-t-surface">
          <h2 className="px-5 pt-4 text-sm font-semibold text-t-ink">Busiest regions</h2>
          {trends.regions.length === 0 ? (
            <p className="p-5 text-sm text-t-muted">No posts in this period.</p>
          ) : (
            <ul className="space-y-2 p-5 pt-3">
              {trends.regions.slice(0, 8).map((row) => {
                const max = trends.regions[0]?.posts ?? 1;
                return (
                  <li key={row.region} className="text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="text-t-ink">{row.region}</span>
                      <span className="tabular-nums text-t-muted">{formatNumber(row.posts)}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-t-bg" aria-hidden>
                      <div
                        className="h-1.5 rounded-full"
                        style={{ width: `${(row.posts / max) * 100}%`, background: VIZ[0] }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
