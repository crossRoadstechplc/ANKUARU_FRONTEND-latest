import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import {
  fetchNewsAnalytics,
  fetchUserAnalytics,
  type Period,
} from "@/features/admin/api/insights.api";
import {
  ChartCard,
  formatDay,
  formatNumber,
  KpiTile,
  SeriesBarChart,
  TimeLineChart,
  VIZ,
} from "@/features/admin/components/charts/charts";
import { Segmented } from "@/features/admin/components/charts/dashboard-charts";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { ANALYTICS_PERIODS } from "@/features/admin/lib/analytics";
import { FormAlert } from "@/features/auth/components/form-alert";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { queryKeys } from "@/shared/api/query-keys";
import { cn } from "@/shared/lib/utils";

const SIGNUP_SERIES = [
  { key: "buyers", label: "Buyers", color: VIZ[0] },
  { key: "sellers", label: "Sellers", color: VIZ[1] },
  { key: "traders", label: "Traders (buy & sell)", color: VIZ[2] },
];
const KYC_SERIES = [{ key: "approved", label: "Verifications approved", color: VIZ[0] }];
const VIEW_SERIES = [
  { key: "views", label: "Views", color: VIZ[0] },
  { key: "readers", label: "Readers", color: VIZ[1] },
];

/** Sign-ups, verification and news readership from the admin analytics APIs. */
export function UsersNewsAnalyticsPage() {
  const [days, setDays] = useState<Period>(30);
  const [selectedPostId, setSelectedPostId] = useState("");
  const users = useQuery({
    queryKey: queryKeys.admin.userAnalytics(days),
    queryFn: () => fetchUserAnalytics(days),
  });
  const news = useQuery({
    queryKey: queryKeys.admin.newsAnalytics(days),
    queryFn: () => fetchNewsAnalytics(days),
  });
  const selectedPost = selectedPostId || news.data?.posts[0]?.id || "";
  const postNews = useQuery({
    queryKey: queryKeys.admin.newsAnalytics(days, selectedPost),
    queryFn: () => fetchNewsAnalytics(days, selectedPost),
    enabled: Boolean(selectedPost),
  });

  return (
    <>
      <AdminPageHeader
        title="Analytics · Users & News"
        description="Sign-ups by trading role, verification, and news readership."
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
      {users.isError || news.isError ? (
        <div role="region" aria-label="Analytics error" className="space-y-3">
          <FormAlert
            message={`Analytics could not be loaded: ${(users.error ?? news.error)?.message}`}
          />
          <button
            type="button"
            className="text-sm font-semibold text-t-primary hover:underline"
            onClick={() => {
              void users.refetch();
              void news.refetch();
            }}
          >
            Retry analytics
          </button>
        </div>
      ) : !users.data || !news.data ? (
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
              label={`New accounts (${days} days)`}
              value={users.data.totals.joined}
              previous={users.data.totals.previous_joined}
            />
            <KpiTile
              label={`Verified (${days} days)`}
              value={users.data.totals.verified}
              previous={users.data.totals.previous_verified}
            />
            <KpiTile
              label="News views"
              value={news.data.totals.views}
              hint={`${news.data.posts.length} published posts`}
            />
            <KpiTile
              label="News readers"
              value={news.data.totals.readers}
              hint="Unique readers in this period"
            />
          </section>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <ChartCard
              title="Sign-ups per week"
              description="By current trading role"
              series={SIGNUP_SERIES}
              rows={users.data.weekly}
              columns={[
                { label: "Week of", value: (row) => formatDay(row.week) },
                { label: "Buyers", value: (row) => row.buyers, align: "right" },
                { label: "Sellers", value: (row) => row.sellers, align: "right" },
                { label: "Traders", value: (row) => row.traders, align: "right" },
              ]}
            >
              <SeriesBarChart
                data={users.data.weekly}
                x="week"
                series={SIGNUP_SERIES}
                stacked
                xFormat={formatDay}
              />
            </ChartCard>
            <ChartCard
              title="Verifications approved per week"
              series={KYC_SERIES}
              rows={users.data.weekly}
              columns={[
                { label: "Week of", value: (row) => formatDay(row.week) },
                { label: "Approved", value: (row) => row.approved, align: "right" },
              ]}
            >
              <TimeLineChart
                data={users.data.weekly}
                x="week"
                series={KYC_SERIES}
                format={formatNumber}
              />
            </ChartCard>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[3fr_2fr]">
            <section className="rounded-xl border border-t-border bg-t-surface">
              <h2 className="px-5 pt-4 text-sm font-semibold text-t-ink">News posts</h2>
              {news.data.posts.length === 0 ? (
                <p className="p-5 text-sm text-t-muted">No published posts yet.</p>
              ) : (
                <div className="overflow-x-auto p-5 pt-3">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead>
                      <tr className="text-[11px] uppercase tracking-wide text-t-muted">
                        <th className="pb-2 font-medium">Post</th>
                        <th className="pb-2 text-right font-medium">Views</th>
                        <th className="pb-2 text-right font-medium">Readers</th>
                        <th className="pb-2 text-right font-medium">Shares</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-t-border">
                      {news.data.posts.map((post) => (
                        <tr key={post.id} className={cn(post.id === selectedPost && "bg-t-bg")}>
                          <td className="py-2">
                            <button
                              type="button"
                              onClick={() => setSelectedPostId(post.id)}
                              aria-pressed={post.id === selectedPost}
                              className="text-left font-medium text-t-ink hover:text-t-primary"
                            >
                              {post.title}
                            </button>
                            <span className="block text-xs text-t-muted">
                              {post.category}
                              {post.published_at ? ` · ${formatDay(post.published_at)}` : ""}
                            </span>
                          </td>
                          <td className="py-2 text-right tabular-nums">
                            {formatNumber(post.views)}
                          </td>
                          <td className="py-2 text-right tabular-nums">
                            {formatNumber(post.readers)}
                          </td>
                          <td className="py-2 text-right tabular-nums">
                            {formatNumber(post.shares)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            {selectedPost && (
              <ChartCard
                title="Daily readership"
                description={postNews.data?.posts[0]?.title ?? "Selected news post"}
                series={VIEW_SERIES}
                rows={postNews.data?.daily ?? []}
                columns={[
                  { label: "Day", value: (row) => formatDay(row.day) },
                  { label: "Views", value: (row) => formatNumber(row.views), align: "right" },
                  { label: "Readers", value: (row) => formatNumber(row.readers), align: "right" },
                ]}
              >
                {postNews.isError ? (
                  <FormAlert
                    message={`Post readership could not be loaded: ${postNews.error.message}`}
                  />
                ) : (
                  <TimeLineChart data={postNews.data?.daily ?? []} x="day" series={VIEW_SERIES} />
                )}
              </ChartCard>
            )}
          </div>
        </>
      )}
    </>
  );
}
