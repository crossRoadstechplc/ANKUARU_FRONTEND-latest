import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import { useState } from "react";

import { fetchNewsStatistics, type NewsPostStats } from "@/features/admin/api/content.api";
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
import { AdminDataTable } from "@/features/admin/components/tables/admin-data-table";
import { AvatarCell, Chip } from "@/features/admin/components/tables/table-cells";
import { downloadCsv } from "@/features/admin/components/tables/table-utils";
import { FormAlert } from "@/features/auth/components/form-alert";
import { queryKeys } from "@/shared/api/query-keys";

const PERIODS = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 365, label: "1 year" },
];
const DAILY = [
  { key: "views", label: "Views", color: VIZ[0] },
  { key: "readers", label: "Readers", color: VIZ[1] },
];
const READS = [
  { key: "readers", label: "Readers", color: VIZ[0] },
  { key: "shares", label: "Shares", color: VIZ[1] },
];
const column = createColumnHelper<NewsPostStats>();

const duration = (seconds: number) =>
  seconds >= 60 ? `${Math.floor(seconds / 60)}m ${seconds % 60}s` : `${seconds}s`;

const columns = [
  column.accessor("title", {
    header: "Post",
    enableHiding: false,
    cell: ({ row: { original: post } }) => (
      <div className="max-w-md">
        <AvatarCell
          name={post.title}
          sub={post.published_at ? `Published ${formatDay(post.published_at)}` : undefined}
        />
      </div>
    ),
  }),
  column.accessor("category", {
    header: "Category",
    cell: (info) => <Chip>{info.getValue<string>()}</Chip>,
  }),
  column.accessor("views", { header: "Views", meta: { align: "right" } }),
  column.accessor("readers", { header: "Readers", meta: { align: "right" } }),
  column.accessor((post) => (post.views ? post.readers / post.views : 0), {
    id: "return",
    header: "Readers / views",
    meta: { align: "right" },
    cell: ({ row: { original: post } }) =>
      post.views ? `${Math.round((post.readers / post.views) * 100)}%` : "—",
  }),
  column.accessor("shares", { header: "Shares", meta: { align: "right" } }),
  column.accessor("avg_read_seconds", {
    header: "Avg. read",
    meta: { align: "right" },
    cell: (info) => (info.getValue<number>() ? duration(info.getValue<number>()) : "—"),
  }),
];

/** How each published news post is read and shared, from real reader events. */
export function PostStatisticsPage() {
  const [days, setDays] = useState(30);
  const stats = useQuery({
    queryKey: queryKeys.content.newsStatistics(days),
    queryFn: () => fetchNewsStatistics(days),
  });
  const posts = stats.data?.posts ?? [];
  const daily = stats.data?.daily ?? [];

  const views = posts.reduce((sum, post) => sum + post.views, 0);
  const readers = daily.reduce((sum, day) => sum + day.readers, 0);
  const shares = posts.reduce((sum, post) => sum + post.shares, 0);
  // Weighted by views, so a much-read post counts for more than a barely-read one.
  const readSeconds = views
    ? Math.round(posts.reduce((sum, post) => sum + post.avg_read_seconds * post.views, 0) / views)
    : 0;
  const byPost = posts
    .filter((post) => post.readers + post.shares > 0)
    .slice(0, 10)
    .map((post) => ({
      title: post.title.length > 22 ? `${post.title.slice(0, 21)}…` : post.title,
      readers: post.readers,
      shares: post.shares,
    }));

  return (
    <>
      <AdminPageHeader
        title="Post Statistics"
        description="How published news posts are read and shared. Counted from readers' visits to each story."
        actions={<Segmented label="Period" value={days} onChange={setDays} options={PERIODS} />}
      />
      {stats.isError && (
        <div className="mb-4">
          <FormAlert message={`Statistics could not be loaded: ${stats.error.message}`} />
        </div>
      )}
      <section aria-label="Headline figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile
          label="Views"
          value={stats.data ? views : "…"}
          hint={`${posts.length} published posts`}
        />
        <KpiTile
          label="Readers"
          value={stats.data ? readers : "…"}
          hint="Different readers per day, added up"
        />
        <KpiTile
          label="Shares"
          value={stats.data ? shares : "…"}
          hint="Share buttons and copied links"
        />
        <KpiTile
          label="Average reading time"
          value={stats.data ? (readSeconds ? duration(readSeconds) : "—") : "…"}
        />
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <ChartCard
          title="Views per day"
          description="All published posts"
          series={DAILY}
          rows={daily}
          columns={[
            { label: "Day", value: (row) => formatDay(row.day) },
            { label: "Views", value: (row) => formatNumber(row.views), align: "right" },
            { label: "Readers", value: (row) => formatNumber(row.readers), align: "right" },
          ]}
        >
          <TimeLineChart data={daily} x="day" series={DAILY} />
        </ChartCard>
        <ChartCard
          title="Readers and shares per post"
          description="The ten most-read posts"
          series={READS}
          rows={byPost}
          columns={[
            { label: "Post", value: (row) => row.title },
            { label: "Readers", value: (row) => formatNumber(row.readers), align: "right" },
            { label: "Shares", value: (row) => formatNumber(row.shares), align: "right" },
          ]}
        >
          <SeriesBarChart data={byPost} x="title" series={READS} />
        </ChartCard>
      </div>

      <div className="mt-6">
        <AdminDataTable
          ariaLabel="Post statistics"
          columns={columns}
          data={posts}
          loading={stats.isPending}
          getRowId={(post) => post.id}
          initialSorting={[{ id: "views", desc: true }]}
          minWidth="860px"
          search={{
            placeholder: "Search posts…",
            text: (post) => `${post.title} ${post.category}`,
          }}
          onRefresh={() => void stats.refetch()}
          onExport={(list) =>
            downloadCsv(
              `post-statistics-${days}d`,
              ["Post", "Category", "Published", "Views", "Readers", "Shares", "Avg read (s)"],
              list.map((post) => [
                post.title,
                post.category,
                post.published_at?.slice(0, 10) ?? "",
                post.views,
                post.readers,
                post.shares,
                post.avg_read_seconds,
              ]),
            )
          }
          columnMenu
          itemNoun="posts"
          pageSize={10}
          emptyMessage="No published posts yet."
        />
      </div>
    </>
  );
}
