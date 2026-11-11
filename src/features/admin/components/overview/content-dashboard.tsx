import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeftRight, FilePlus2, FileText } from "lucide-react";

import {
  fetchAdminExchangeRates,
  fetchAdminPosts,
  fetchNewsStatistics,
} from "@/features/admin/api/content.api";
import {
  ChartCard,
  formatDay,
  formatNumber,
  TimeLineChart,
  VIZ,
} from "@/features/admin/components/charts/charts";
import { AdminCard, StatCard, StatusBadge } from "@/features/admin/components/page/admin-page";
import { useAdminAccess } from "@/features/admin/hooks/use-admin-access";
import { FormAlert } from "@/features/auth/components/form-alert";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import { queryKeys } from "@/shared/api/query-keys";
import { Skeleton } from "@/shared/components/ui/skeleton";

const DAY = 86_400_000;
const READ_DAYS = 30 as const;
const VIEW_SERIES = [
  { key: "views", label: "Views", color: VIZ[0] },
  { key: "readers", label: "Readers", color: VIZ[1] },
];

/** Content managers: their posts, the latest exchange rate and readership. */
export function ContentDashboard() {
  const access = useAdminAccess();
  const canContent = access.can("content.manage");
  const posts = useQuery({
    queryKey: queryKeys.content.posts("News"),
    queryFn: () => fetchAdminPosts("News"),
    enabled: canContent,
  });
  const rates = useQuery({
    queryKey: queryKeys.content.exchangeRates,
    queryFn: fetchAdminExchangeRates,
    enabled: canContent,
  });

  if (!canContent)
    return (
      <AdminCard title="Nothing to show yet" tools={false}>
        <p className="text-sm text-t-muted">
          Your role has no content permissions. Ask a super admin to update it.
        </p>
      </AdminCard>
    );

  const all = posts.data ?? [];
  const published = all.filter((post) => post.status === "Published");
  const drafts = all.filter((post) => post.status === "Draft");
  const monthAgo = Date.now() - 30 * DAY;
  const thisMonth = published.filter(
    (post) => post.published_at && Date.parse(post.published_at) >= monthAgo,
  ).length;
  const latestRate = rates.data?.[0];

  return (
    <>
      {(posts.isError || rates.isError) && (
        <div className="mb-4">
          <FormAlert
            message={`Some content could not be loaded: ${(posts.error ?? rates.error)?.message}`}
          />
        </div>
      )}

      <section aria-label="Content summary" className="mb-4 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Published posts"
          value={posts.data ? published.length : undefined}
          hint="On the news page"
          link={{ to: "/admin/content" }}
        />
        <StatCard
          label="Drafts"
          value={posts.data ? drafts.length : undefined}
          hint="Not yet published"
          link={{ to: "/admin/content" }}
        />
        <StatCard
          label="Published this month"
          value={posts.data ? thisMonth : undefined}
          hint="Last 30 days"
          link={{ to: "/admin/content" }}
        />
        <StatCard
          label={
            latestRate
              ? `${latestRate.base_currency}/${latestRate.quote_currency} rate`
              : "Exchange rate"
          }
          value={rates.data ? (latestRate?.rate ?? "None yet") : undefined}
          hint={latestRate ? `From ${formatDashDate(latestRate.effective_at)}` : "Record one"}
          link={{ to: "/admin/content/rates" }}
        />
      </section>

      <div className="mb-4 flex flex-wrap gap-2">
        <QuickLink to="/admin/content" icon={FilePlus2} label="Write a news post" />
        <QuickLink to="/admin/content/rates" icon={ArrowLeftRight} label="Add exchange rate" />
        <QuickLink to="/admin/content/resources" icon={FileText} label="Add a resource" />
      </div>

      <Readership />

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,1fr)]">
        <AdminCard
          title="Recent posts"
          tools={false}
          action={
            <Link
              to="/admin/content"
              className="text-xs font-semibold text-t-primary hover:underline"
            >
              View all
            </Link>
          }
        >
          {posts.isPending ? (
            <div className="space-y-3">
              {[0, 1, 2].map((row) => (
                <Skeleton key={row} className="h-9 w-full" />
              ))}
            </div>
          ) : all.length === 0 ? (
            <p className="py-2 text-sm text-t-muted">No posts yet. Write your first story.</p>
          ) : (
            <ul className="divide-y divide-t-border">
              {all.slice(0, 5).map((post) => (
                <li key={post.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-t-ink">{post.title}</p>
                    <p className="truncate text-xs text-t-muted">
                      {post.category} · {formatDashDate(post.published_at ?? post.created_at)}
                    </p>
                  </div>
                  <span className="w-24 shrink-0 text-right">
                    <StatusBadge status={post.status} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
        <TopRead />
      </div>
    </>
  );
}

function QuickLink({
  to,
  icon: Icon,
  label,
}: {
  to: string;
  icon: typeof FilePlus2;
  label: string;
}) {
  return (
    <Link
      to={to}
      className="inline-flex h-9 items-center gap-2 rounded-lg border border-t-border bg-t-surface px-3 text-sm font-medium text-t-ink transition-colors hover:border-t-primary/40 hover:bg-t-bg"
    >
      <Icon className="h-4 w-4 text-t-primary" aria-hidden /> {label}
    </Link>
  );
}

/** Views and readers per day over the last month, from real reader events. */
function Readership() {
  const stats = useNewsStatistics();
  const days = stats.data?.daily ?? [];
  return (
    <ChartCard
      title="News views per day"
      description={`All published posts, last ${READ_DAYS} days`}
      series={VIEW_SERIES}
      rows={days}
      columns={[
        { label: "Day", value: (row) => formatDay(row.day) },
        { label: "Views", value: (row) => formatNumber(row.views), align: "right" },
        { label: "Readers", value: (row) => formatNumber(row.readers), align: "right" },
      ]}
    >
      <TimeLineChart data={days} x="day" series={VIEW_SERIES} height={200} />
    </ChartCard>
  );
}

/** The most-read published posts this month. */
function TopRead() {
  const stats = useNewsStatistics();
  const top = (stats.data?.posts ?? []).filter((post) => post.views > 0).slice(0, 5);
  const most = Math.max(1, ...top.map((post) => post.views));
  return (
    <AdminCard
      title="Most read"
      tools={false}
      action={
        <Link
          to="/admin/content/statistics"
          className="text-xs font-semibold text-t-primary hover:underline"
        >
          Statistics
        </Link>
      }
    >
      {stats.isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((row) => (
            <Skeleton key={row} className="h-7 w-full" />
          ))}
        </div>
      ) : top.length === 0 ? (
        <p className="py-2 text-sm text-t-muted">
          No reads yet. Views appear as readers open published stories.
        </p>
      ) : (
        <ul className="space-y-3">
          {top.map((post) => (
            <li key={post.id}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate text-t-ink">{post.title}</span>
                <span className="shrink-0 font-medium tabular-nums text-t-ink">
                  {formatNumber(post.views)}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-t-bg" aria-hidden>
                <div
                  className="h-1.5 rounded-full bg-t-primary"
                  style={{ width: `${(post.views / most) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </AdminCard>
  );
}

function useNewsStatistics() {
  return useQuery({
    queryKey: queryKeys.content.newsStatistics(READ_DAYS),
    queryFn: () => fetchNewsStatistics(READ_DAYS),
  });
}
