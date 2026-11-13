import { useIsFetching, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { RefreshCw } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import {
  fetchAnalytics,
  fetchTrends,
  type Period,
  type ProductTrend,
} from "@/features/admin/api/insights.api";
import {
  formatDay,
  formatMoney,
  formatNumber,
  VIZ,
} from "@/features/admin/components/charts/charts";
import {
  DonutChart,
  HorizontalBarChart,
  KpiCard,
  Panel,
  Segmented,
  TrendAreaChart,
} from "@/features/admin/components/charts/dashboard-charts";
import { ContentDashboard } from "@/features/admin/components/overview/content-dashboard";
import { LiveToggle } from "@/features/admin/components/overview/dashboard-controls";
import { AdminPageHeader, StatusBadge } from "@/features/admin/components/page/admin-page";
import { btnIcon } from "@/features/admin/components/page/buttons";
import { AdminDataTable } from "@/features/admin/components/tables/admin-data-table";
import { AvatarCell } from "@/features/admin/components/tables/table-cells";
import { ANALYTICS_PERIODS as PERIODS } from "@/features/admin/lib/analytics";
import { useAdminAccess } from "@/features/admin/hooks/use-admin-access";
import { useAdminOverview } from "@/features/admin/hooks/use-admin-overview";
import { useAdminUsers } from "@/features/admin/hooks/use-admin-users";
import { useLiveInterval } from "@/features/admin/hooks/use-live-interval";
import { usePendingKyc } from "@/features/admin/hooks/use-kyc-queue";
import { useRecentListings } from "@/features/admin/hooks/use-listing-review";
import { FormAlert } from "@/features/auth/components/form-alert";
import { useSession } from "@/features/auth/hooks/use-session";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import { queryKeys } from "@/shared/api/query-keys";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

const NO_FILTERS = {};

const DESCRIPTIONS: Record<string, string> = {
  moderator: "Your review queue and listing activity across the selected period.",
  content_manager: "Your news posts, readership and exchange rates.",
};

/**
 * The staff member's own dashboard: moderators see their review queue,
 * content managers their posts and readership, admins the whole marketplace.
 * Each part also checks its permission, so edited role grants still apply.
 */
export function AdminOverviewPage() {
  const { user } = useSession();
  const access = useAdminAccess();
  const queryClient = useQueryClient();
  const refreshing = useIsFetching({ queryKey: queryKeys.admin.all }) > 0;
  const greeting = useGreeting();
  const firstName = user?.display_name.split(/\s+/)[0];
  const role = access.role;
  const [days, setDays] = useState<Period>(90);
  const showPeriod = access.loaded && role !== "content_manager";

  return (
    <>
      <AdminPageHeader
        title="Overview"
        heading={firstName ? `${greeting}, ${firstName}` : greeting}
        description={
          (role && DESCRIPTIONS[role]) ??
          "Offers, inquiries and marketplace performance across the selected period."
        }
        actions={
          <>
            <LiveToggle />
            <button
              type="button"
              onClick={() => void queryClient.invalidateQueries({ queryKey: queryKeys.admin.all })}
              disabled={refreshing}
              aria-label="Refresh"
              title="Refresh"
              className={btnIcon}
            >
              <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} aria-hidden />
            </button>
            {showPeriod && (
              <Segmented
                label="Period"
                value={days}
                onChange={setDays}
                options={PERIODS.map((period) => ({ value: period.days, label: period.label }))}
              />
            )}
          </>
        }
      />
      {!access.loaded ? (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4" aria-label="Loading dashboard">
          {[0, 1, 2, 3].map((tile) => (
            <Skeleton key={tile} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : role === "content_manager" ? (
        <ContentDashboard />
      ) : role === "moderator" ? (
        <ModeratorDashboard days={days} />
      ) : (
        <AdminDashboard days={days} />
      )}
    </>
  );
}

function OverviewError() {
  const overview = useAdminOverview();
  return overview.isError ? (
    <div className="mb-4">
      <FormAlert message={`The overview could not be loaded: ${overview.error.message}`} />
    </div>
  ) : null;
}

/** Super admins and platform admins: the whole marketplace. */
function AdminDashboard({ days }: { days: Period }) {
  const access = useAdminAccess();
  const data = useAdminOverview().data;
  const canUsers = access.can("users.manage");
  const canKyc = access.can("kyc.review");
  const canModerate = access.can("moderation.manage");

  return (
    <div className="space-y-4">
      <OverviewError />
      <Analysis days={days} signups={canUsers} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
        {canModerate && <RecentListings />}
        <MarketNow data={data} canUsers={canUsers} canKyc={canKyc} canModerate={canModerate} />
        {canUsers && <NewestAccounts />}
        {canKyc && <VerificationRequests />}
      </div>
    </div>
  );
}

/** Moderators: the review queue, verification and listing activity. */
function ModeratorDashboard({ days }: { days: Period }) {
  const access = useAdminAccess();
  const data = useAdminOverview().data;
  const canKyc = access.can("kyc.review");
  const canModerate = access.can("moderation.manage");

  return (
    <div className="space-y-4">
      <OverviewError />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
        {canModerate && <RecentListings />}
        <MarketNow data={data} canUsers={false} canKyc={canKyc} canModerate={canModerate} />
      </div>
      {canModerate && <Analysis days={days} signups={false} />}
      {canKyc && <VerificationRequests />}
    </div>
  );
}

/** Live counts from the API, each linking to where the work is. */
function MarketNow({
  data,
  canUsers,
  canKyc,
  canModerate,
}: {
  data: ReturnType<typeof useAdminOverview>["data"];
  canUsers: boolean;
  canKyc: boolean;
  canModerate: boolean;
}) {
  const rows: { label: string; value: number | undefined; to: string; urgent?: boolean }[] = [
    ...(canUsers
      ? [{ label: "Registered traders", value: data?.traders, to: "/admin/users" }]
      : []),
    ...(canModerate
      ? [
          { label: "Active listings", value: data?.active_listings, to: "/admin/listings" },
          {
            label: "Waiting for approval",
            value: data?.pending_review,
            to: "/admin/moderation",
            urgent: true,
          },
          { label: "Flagged listings", value: data?.flagged, to: "/admin/listings", urgent: true },
          { label: "Open inquiries", value: data?.open_inquiries, to: "/admin/inquiries" },
        ]
      : []),
    ...(canKyc
      ? [
          {
            label: "Verification requests",
            value: data?.pending_verifications,
            to: "/admin/verification",
            urgent: true,
          },
        ]
      : []),
  ];
  return (
    <Panel title="Marketplace right now" flush>
      <ul className="divide-y divide-t-border">
        {rows.map((row) => (
          <li key={row.label}>
            <Link
              to={row.to}
              className="flex items-center gap-3 px-5 py-3 text-sm transition-colors hover:bg-t-bg"
            >
              <span className="flex-1 text-t-ink/85">{row.label}</span>
              {row.value === undefined ? (
                <Skeleton className="h-4 w-8" />
              ) : (
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    row.urgent && row.value > 0 ? "text-[var(--t-accent-ink)]" : "text-t-ink",
                  )}
                >
                  {formatNumber(row.value)}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** "Good morning" and so on, from the viewer's clock once the page is in the browser. */
function useGreeting() {
  const [greeting, setGreeting] = useState("Welcome back");
  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");
  }, []);
  return greeting;
}

function ViewAll({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      aria-label={label}
      className="text-xs font-semibold text-t-primary hover:underline"
    >
      View all
    </Link>
  );
}

/** A simple read-only list: a line per row, with a loading and an empty state. */
function SimpleList<T>({
  query,
  empty,
  children,
}: {
  query: { isPending: boolean; isError: boolean; error: Error | null; data: T[] | undefined };
  empty: string;
  children: (item: T, index: number) => ReactNode;
}) {
  if (query.isPending) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((row) => (
          <Skeleton key={row} className="h-9 w-full" />
        ))}
      </div>
    );
  }
  if (query.isError) return <FormAlert message={query.error?.message ?? "Could not load."} />;
  if (!query.data?.length) return <p className="py-2 text-sm text-t-muted">{empty}</p>;
  return <ul className="divide-y divide-t-border">{query.data.map(children)}</ul>;
}

function Row({
  title,
  subtitle,
  side,
  badge,
}: {
  title: ReactNode;
  subtitle: ReactNode;
  side?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-t-ink">{title}</p>
        <p className="truncate text-xs text-t-muted">{subtitle}</p>
      </div>
      {side && <span className="shrink-0 text-sm tabular-nums text-t-ink">{side}</span>}
      {badge && <span className="w-28 shrink-0 text-right">{badge}</span>}
    </li>
  );
}

function RecentListings() {
  const listings = useRecentListings(5);
  return (
    <Panel
      title="Recent listings"
      action={<ViewAll to="/admin/listings" label="View all listings" />}
    >
      <SimpleList query={listings} empty="No listings yet.">
        {(listing) => (
          <Row
            key={listing.id}
            title={listing.product_name ?? listing.product}
            subtitle={`${listing.reference} · ${listing.owner_name ?? "Unknown trader"}`}
            side={
              listing.price_amount != null
                ? `${listing.price_currency} ${listing.price_amount.toLocaleString()}`
                : null
            }
            badge={<StatusBadge status={listing.status} />}
          />
        )}
      </SimpleList>
    </Panel>
  );
}

function NewestAccounts() {
  const list = useAdminUsers(NO_FILTERS);
  const query = {
    isPending: list.isPending,
    isError: list.isError,
    error: list.error,
    data: list.users.slice(0, 5),
  };
  return (
    <Panel
      title="Newest users and profiles"
      action={<ViewAll to="/admin/users" label="View all users" />}
    >
      <SimpleList query={query} empty="No users or profiles yet.">
        {(account) => (
          <Row
            key={account.id}
            title={account.display_name}
            subtitle={account.email ?? "Legacy profile · not claimed"}
            side={
              <span className="text-xs text-t-muted">{formatDashDate(account.created_at)}</span>
            }
            badge={<StatusBadge status={account.status} />}
          />
        )}
      </SimpleList>
    </Panel>
  );
}

function VerificationRequests() {
  const pending = usePendingKyc(4);
  return (
    <Panel
      title="Verification requests"
      action={<ViewAll to="/admin/verification" label="View all verification requests" />}
    >
      <SimpleList query={pending} empty="No traders are waiting for verification.">
        {(request, index) => (
          <li key={request.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-t-soft text-xs font-semibold text-t-primary">
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-t-ink">{request.trader_name}</p>
              <p className="truncate text-xs text-t-muted">{request.document_summary}</p>
            </div>
            <span className="shrink-0 text-xs text-t-muted">
              {formatDashDate(request.created_at)}
            </span>
          </li>
        )}
      </SimpleList>
    </Panel>
  );
}

const POST_SERIES = [
  { key: "offers", label: "Offers (sell)", color: VIZ[0] },
  { key: "inquiries", label: "Inquiries (buy)", color: VIZ[1] },
];
/** Status colours keep their meaning (good, waiting, done, refused); each has a label. */
const STATUS_COLORS: Record<string, string> = {
  Active: "var(--t-success)",
  "Closing Soon": "var(--viz-2)",
  "Pending Review": "var(--t-cta)",
  Closed: "#a3a9b3",
  Rejected: "#e5484d",
};

const percentChange = (current: number, previous: number) =>
  previous > 0 ? Math.round(((current - previous) / previous) * 1000) / 10 : null;

type TopRow = ProductTrend & { categoryName: string; currency: string };
const topColumn = createColumnHelper<TopRow>();
const topColumns = [
  topColumn.accessor("name", {
    id: "product",
    header: "Product",
    cell: ({ row: { original: row } }) => <AvatarCell name={row.name} sub={row.categoryName} />,
  }),
  topColumn.accessor("posts", { header: "Posts", meta: { align: "right" } }),
  topColumn.accessor("views", {
    header: "Views",
    meta: { align: "right" },
    cell: (info) => formatNumber(info.getValue<number>()),
  }),
  topColumn.accessor("avg_price", {
    header: "Avg. price",
    meta: { align: "right", className: "whitespace-nowrap" },
    sortUndefined: "last",
    cell: (info) =>
      info.getValue<number | null>() === null ? (
        <span className="text-t-muted">—</span>
      ) : (
        formatMoney(info.getValue<number>(), info.row.original.currency)
      ),
  }),
  topColumn.accessor((row) => percentChange(row.posts, row.previous_posts), {
    id: "change",
    header: "Trend",
    meta: { align: "right" },
    cell: (info) => {
      const change = info.getValue<number | null>();
      return change === null ? (
        <span className="text-t-muted">New</span>
      ) : (
        <span className={cn("font-medium", change >= 0 ? "text-t-success" : "text-red-600")}>
          {change >= 0 ? "+" : ""}
          {change}%
        </span>
      );
    },
  }),
];

/** Marketplace figures from the API, refreshed with the dashboard's live controls. */
function Analysis({ days, signups }: { days: Period; signups: boolean }) {
  const refetchInterval = useLiveInterval(60_000);
  const analytics = useQuery({
    queryKey: queryKeys.admin.analytics(days),
    queryFn: () => fetchAnalytics(days),
    refetchInterval,
  });
  const trends = useQuery({
    queryKey: queryKeys.admin.trends({ days }),
    queryFn: () => fetchTrends({ days }),
    refetchInterval,
  });

  if (analytics.isError || trends.isError) {
    return (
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
    );
  }
  if (!analytics.data || !trends.data) {
    return (
      <div
        aria-label="Loading analytics"
        role="status"
        className="grid grid-cols-2 gap-4 xl:grid-cols-4"
      >
        {[0, 1, 2, 3].map((tile) => (
          <Skeleton key={tile} className="h-40 rounded-xl" />
        ))}
      </div>
    );
  }

  const { totals, daily, listings_by_category, listings_by_status } = analytics.data;
  const trendData = trends.data;
  const figures = {
    offers: totals.new_offers,
    offersChange: percentChange(totals.new_offers, totals.previous_new_offers),
    inquiries: totals.new_requests,
    inquiriesChange: percentChange(totals.new_requests, totals.previous_new_requests),
    views: totals.views,
    viewsChange: percentChange(totals.views, totals.previous_views),
    signups: totals.new_accounts,
    signupsChange: percentChange(totals.new_accounts, totals.previous_new_accounts),
    signupTrend: daily.map((day) => day.accounts),
    weekly: trendData.weekly.map((week) => ({
      week: week.week,
      offers: week.sell_posts,
      inquiries: week.buy_posts,
      views: week.views,
    })),
    statuses: listings_by_status.map(({ status, count }) => ({
      label: status,
      value: count,
      color: STATUS_COLORS[status] ?? "var(--t-muted)",
    })),
    total: listings_by_status.reduce((sum, row) => sum + row.count, 0),
    byCommodity: listings_by_category.map((row) => ({
      name: row.name,
      offers: row.sell,
      inquiries: row.buy,
    })),
    top: trendData.products.slice(0, 6).map((row) => ({
      ...row,
      categoryName:
        listings_by_category.find((category) => category.category === row.category)?.name ??
        row.category,
      currency: trendData.currency,
    })),
  };
  const period = PERIODS.find((item) => item.days === days)?.label ?? `${days} days`;

  return (
    <>
      <section aria-label="Headline figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Sell offers posted"
          value={formatNumber(figures.offers)}
          change={figures.offersChange}
          trend={figures.weekly.map((week) => week.offers)}
        />
        <KpiCard
          label="Buy requests posted"
          value={formatNumber(figures.inquiries)}
          change={figures.inquiriesChange}
          trend={figures.weekly.map((week) => week.inquiries)}
          color="var(--viz-2)"
        />
        <KpiCard
          label="Listing views"
          hint="Lifetime views of listings posted in this period"
          value={formatNumber(figures.views)}
          change={figures.viewsChange}
          trend={figures.weekly.map((week) => week.views)}
        />
        {signups ? (
          <KpiCard
            label="New accounts"
            value={formatNumber(figures.signups)}
            change={figures.signupsChange}
            trend={figures.signupTrend}
            color="var(--viz-3)"
          />
        ) : (
          <KpiCard
            label="Posts per week"
            value={formatNumber(Math.round((figures.offers + figures.inquiries) / (days / 7)))}
            hint={`Average over ${period}`}
            trend={figures.weekly.map((week) => week.offers + week.inquiries)}
            color="var(--viz-3)"
          />
        )}
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.85fr)_minmax(300px,1fr)]">
        <Panel
          title="Posting trend"
          action={
            <div className="flex items-center gap-3">
              <ul className="hidden gap-3 text-xs text-t-muted sm:flex" aria-label="Legend">
                {POST_SERIES.map((entry) => (
                  <li key={entry.key} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: entry.color }}
                      aria-hidden
                    />
                    {entry.label}
                  </li>
                ))}
              </ul>
            </div>
          }
        >
          {figures.offers + figures.inquiries > 0 ? (
            <>
              <TrendAreaChart
                data={figures.weekly}
                x="week"
                series={POST_SERIES}
                xFormat={formatDay}
              />
              <p className="mt-3 text-xs text-t-muted">Includes the current, incomplete week.</p>
            </>
          ) : (
            <p className="py-10 text-center text-sm text-t-muted">No posts in this period.</p>
          )}
        </Panel>
        <Panel
          title="Listings by status"
          action={<span className="text-xs text-t-muted">All listings</span>}
        >
          {figures.total > 0 ? (
            <DonutChart
              data={figures.statuses}
              centerLabel={{ value: formatNumber(figures.total), caption: "listings" }}
            />
          ) : (
            <p className="py-10 text-center text-sm text-t-muted">No listings yet.</p>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Panel title="Posts by commodity">
          {figures.byCommodity.length ? (
            <>
              <HorizontalBarChart
                data={figures.byCommodity}
                y="name"
                series={POST_SERIES}
                stacked
              />
              <ul className="mt-3 flex gap-4 text-xs text-t-muted" aria-label="Legend">
                {POST_SERIES.map((entry) => (
                  <li key={entry.key} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: entry.color }}
                      aria-hidden
                    />
                    {entry.label}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="py-10 text-center text-sm text-t-muted">No posts in this period.</p>
          )}
        </Panel>
        <Panel
          title="Top products"
          flush
          action={
            <Link
              to="/admin/analytics"
              className="text-xs font-semibold text-t-primary hover:underline"
            >
              Full analytics
            </Link>
          }
        >
          <AdminDataTable
            ariaLabel="Top products"
            columns={topColumns}
            data={figures.top}
            getRowId={(row) => `${row.category}:${row.product}`}
            minWidth="560px"
            className="rounded-none border-0 shadow-none"
            emptyMessage="No posts in this period."
          />
        </Panel>
      </div>
    </>
  );
}
