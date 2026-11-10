import { Link, useNavigate } from "@tanstack/react-router";
import {
  ClipboardList,
  History,
  Inbox,
  MessageSquare,
  PackagePlus,
  Send,
  Trophy,
} from "lucide-react";

import { useSession } from "@/features/auth/hooks/use-session";
import { ActivityList } from "@/features/dashboard/components/activity-list";
import { ListingsTable } from "@/features/dashboard/components/listings-table";
import { MetricCard } from "@/features/dashboard/components/overview/metric-card";
import { RecentInquiries } from "@/features/dashboard/components/overview/recent-inquiries";
import { TopListings } from "@/features/dashboard/components/overview/top-listings";
import {
  KpiGridSkeleton,
  TableRowsSkeleton,
} from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { PageHeader, Segmented, WsCard } from "@/features/dashboard/components/ui/workspace";
import { wsButton } from "@/features/dashboard/components/ui/workspace-styles";
import {
  useMyInquiries,
  useMyListingRows,
  useTraderDashboard,
  useTraderActivity,
} from "@/features/dashboard/hooks/use-trader-desk";
import {
  percentChange,
  type DayPoint,
  type RangeDays,
} from "@/features/dashboard/lib/trader-stats";
import { useTraderUiStore } from "@/features/dashboard/stores/trader-ui-store";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import { FormAlert } from "@/features/auth/components/form-alert";

const dayLabel = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

function dashboardSeries(
  days: { day: string; received: number; sent: number; posted: number }[] | undefined,
  key: "received" | "sent" | "posted",
): DayPoint[] {
  return (days ?? []).map((point) => {
    const date = new Date(`${point.day}T00:00:00Z`);
    return {
      date: date.toISOString(),
      label: dayLabel.format(date),
      value: point[key],
    };
  });
}

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

const RANGES: { value: `${RangeDays}`; label: string }[] = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

/**
 * The trader's home, laid out as an analytics dashboard: three metric cards
 * for the chosen period, then recent inquiries beside a timeline, then the
 * trader's listings beside their most asked-about ones.
 */
export function DashboardOverviewPage() {
  const { user } = useSession();
  const navigate = useNavigate();
  const { rows, isPending } = useMyListingRows();
  const { inquiries, isPending: inquiriesPending } = useMyInquiries();
  const range = useTraderUiStore((state) => state.range);
  const setRange = useTraderUiStore((state) => state.setRange);
  const activity = useTraderActivity();
  const dashboard = useTraderDashboard(range);

  const firstName = user?.display_name.trim().split(/\s+/)[0];
  const received = inquiries.filter((inquiry) => inquiry.seller_id === user?.id);
  const sent = inquiries.filter((inquiry) => inquiry.buyer_id === user?.id);
  const newInquiries =
    dashboard.summary?.totals.new_received ??
    received.filter((inquiry) => inquiry.status === "New").length;
  return (
    <>
      <PageHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ""}`}
        subtitle="Here's how your listings and conversations are doing."
        extra={
          <>
            {newInquiries > 0 && (
              <Link to="/dashboard/inquiries" className={wsButton.primary}>
                <MessageSquare className="h-4 w-4" aria-hidden />
                Reply to {newInquiries} new {newInquiries === 1 ? "inquiry" : "inquiries"}
              </Link>
            )}
            <Segmented
              label="Period"
              value={`${range}`}
              options={RANGES}
              onChange={(value) => setRange(Number(value) as RangeDays)}
            />
          </>
        }
      />

      <div className="space-y-6">
        {dashboard.isError && (
          <div className="space-y-3">
            <FormAlert
              message={`Dashboard analytics could not be loaded: ${dashboard.error.message}`}
            />
            <button
              type="button"
              onClick={() => void dashboard.refetch()}
              className={wsButton.link}
            >
              Retry dashboard analytics
            </button>
          </div>
        )}

        {dashboard.isPending ? (
          <KpiGridSkeleton />
        ) : dashboard.summary ? (
          <section
            aria-label={`Last ${range} days`}
            className="grid gap-6 lg:grid-cols-2 xl:grid-cols-[10fr_7fr_7fr]"
          >
            <MetricCard
              title="Inquiries received"
              icon={Inbox}
              value={dashboard.summary.totals.received}
              change={percentChange(
                dashboard.summary.totals.received,
                dashboard.summary.totals.previous_received,
              )}
              series={dashboardSeries(dashboard.summary.daily, "received")}
              chart="area"
              color="var(--t-primary)"
              unit="received"
              link={{ to: "/dashboard/inquiries", label: "View received inquiries" }}
              footer={
                <>
                  <span className="font-medium text-t-ink">{newInquiries}</span> waiting for a reply
                </>
              }
            />
            <MetricCard
              title="Inquiries sent"
              icon={Send}
              value={dashboard.summary.totals.sent}
              change={percentChange(
                dashboard.summary.totals.sent,
                dashboard.summary.totals.previous_sent,
              )}
              series={dashboardSeries(dashboard.summary.daily, "sent")}
              chart="bar"
              color="var(--t-chart-2)"
              unit="sent"
              footer={
                <>
                  <span className="font-medium text-t-ink">{sent.length}</span> sent in total
                </>
              }
            />
            <MetricCard
              title={`IOIs & RFQs posted · last ${range} days`}
              icon={ClipboardList}
              value={dashboard.summary.totals.posted}
              change={percentChange(
                dashboard.summary.totals.posted,
                dashboard.summary.totals.previous_posted,
              )}
              series={dashboardSeries(dashboard.summary.daily, "posted")}
              chart="bar"
              color="var(--t-chart-3)"
              unit="IOIs/RFQs posted"
              link={{ to: "/dashboard/iois", label: "View my IOIs and RFQs" }}
              footer={
                <Link to="/dashboard/iois" search={{}} className="hover:text-t-primary">
                  <span className="font-medium text-t-ink">
                    {isPending ? "…" : rows.length}
                  </span>{" "}
                  total ·{" "}
                  <span className="font-medium text-t-ink">
                    {dashboard.summary.totals.active_listings}
                  </span>{" "}
                  active now
                </Link>
              }
            />
          </section>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[15fr_9fr]">
          <WsCard
            title="Recent inquiries"
            icon={MessageSquare}
            flush
            extra={
              <Link to="/dashboard/inquiries" className={wsButton.link}>
                View all
              </Link>
            }
          >
            {inquiriesPending ? (
              <div className="p-5">
                <TableRowsSkeleton rows={4} label="Loading inquiries" />
              </div>
            ) : (
              <RecentInquiries inquiries={inquiries} userId={user?.id} />
            )}
          </WsCard>

          <WsCard
            title="Timeline"
            icon={History}
            extra={
              <Link to="/dashboard/activity" className={wsButton.link}>
                View all
              </Link>
            }
          >
            {activity.isPending ? (
              <TableRowsSkeleton rows={4} label="Loading activity" />
            ) : (
              <ActivityList items={activity.items.slice(0, 6)} />
            )}
          </WsCard>
        </div>

        <div className="grid gap-6 xl:grid-cols-[15fr_9fr]">
          <WsCard
            title="Your listings"
            icon={ClipboardList}
            flush
            extra={
              <Link to="/dashboard/iois" search={{}} className={wsButton.link}>
                View all
              </Link>
            }
          >
            {isPending ? (
              <div className="p-5">
                <TableRowsSkeleton rows={3} label="Loading your listings" />
              </div>
            ) : rows.length === 0 ? (
              <div className="p-5">
                <EmptyHint
                  icon={PackagePlus}
                  title="You haven't posted a listing yet"
                  description="Post what you're selling or what you need. Your listings and their inquiries will show here."
                  action={
                    <Link to="/dashboard/post-listing" search={{}} className={emptyHintActionClass}>
                      Post a listing
                    </Link>
                  }
                />
              </div>
            ) : (
              <ListingsTable
                compact
                rows={rows.slice(0, 5)}
                onOpen={(row) =>
                  void navigate({ to: "/dashboard/iois", search: { listing: row.id } })
                }
              />
            )}
          </WsCard>

          <WsCard title="Most asked about" icon={Trophy}>
            {isPending ? (
              <TableRowsSkeleton rows={3} label="Loading listings" />
            ) : (
              <TopListings rows={rows} />
            )}
          </WsCard>
        </div>
      </div>
    </>
  );
}
