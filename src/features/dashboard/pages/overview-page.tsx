import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ClipboardList,
  Eye,
  Inbox,
  MessageSquare,
  PackagePlus,
  Plus,
  type LucideIcon,
} from "lucide-react";

import { useSession } from "@/features/auth/hooks/use-session";
import { FormAlert } from "@/features/auth/components/form-alert";
import { ListingsTable } from "@/features/dashboard/components/listings-table";
import { LatestAnnouncements } from "@/features/dashboard/components/overview/latest-announcements";
import { RecentInquiries } from "@/features/dashboard/components/overview/recent-inquiries";
import {
  KpiGridSkeleton,
  TableRowsSkeleton,
} from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { PageHeader, WsCard } from "@/features/dashboard/components/ui/workspace";
import { wsButton } from "@/features/dashboard/components/ui/workspace-styles";
import {
  useMyInquiries,
  useMyListingRows,
  useTraderDashboard,
} from "@/features/dashboard/hooks/use-trader-desk";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import { cn } from "@/shared/lib/utils";

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

/**
 * The trader's home, kept to what they act on: inquiries waiting for a reply,
 * their listings, and posting a new one. Detailed history lives on Activity.
 */
export function DashboardOverviewPage() {
  const { user } = useSession();
  const navigate = useNavigate();
  const { rows, isPending } = useMyListingRows();
  const { inquiries, isPending: inquiriesPending } = useMyInquiries();
  const dashboard = useTraderDashboard(30);

  const totalViews = rows.reduce((sum, row) => sum + row.views, 0);
  const firstName = user?.display_name.trim().split(/\s+/)[0];
  const waiting =
    dashboard.summary?.totals.new_received ??
    inquiries.filter((inquiry) => inquiry.seller_id === user?.id && inquiry.status === "New")
      .length;

  return (
    <>
      <PageHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ""}`}
        subtitle={undefined}
        extra={
          <Link to="/dashboard/post-listing" search={{}} className={wsButton.primary}>
            <Plus className="h-4 w-4" aria-hidden />
            Post a listing
          </Link>
        }
      />

      <div className="space-y-6">
        {dashboard.isError && (
          <div className="space-y-2">
            <FormAlert message={`Your numbers could not be loaded: ${dashboard.error.message}`} />
            <button
              type="button"
              onClick={() => void dashboard.refetch()}
              className={wsButton.link}
            >
              Try again
            </button>
          </div>
        )}

        {dashboard.isPending ? (
          <KpiGridSkeleton />
        ) : dashboard.summary ? (
          <section aria-label="At a glance" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile
              icon={MessageSquare}
              label="Waiting for your reply"
              value={waiting}
              highlight={waiting > 0}
              to="/dashboard/inquiries"
              action="Reply now"
            />
            <StatTile
              icon={ClipboardList}
              label="Active listings"
              value={dashboard.summary.totals.active_listings}
              to="/dashboard/iois"
              action="Manage listings"
            />
            <StatTile
              icon={Eye}
              label="Views on your listings"
              value={totalViews}
              to="/dashboard/iois"
              action="See per listing"
            />
            <StatTile
              icon={Inbox}
              label="Inquiries in the last 30 days"
              value={dashboard.summary.totals.received}
              to="/dashboard/inquiries"
              action="See all inquiries"
            />
          </section>
        ) : null}

        <LatestAnnouncements />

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
                description="No listings yet."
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
      </div>
    </>
  );
}

/** One number that matters, with the place to act on it. */
function StatTile({
  icon: Icon,
  label,
  value,
  highlight = false,
  to,
  action,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  highlight?: boolean;
  to: "/dashboard/inquiries" | "/dashboard/iois";
  action: string;
}) {
  return (
    <Link
      to={to}
      search={{}}
      className={cn(
        "group flex flex-col rounded-xl border bg-t-surface p-5 shadow-sm transition hover:border-t-primary",
        highlight ? "border-t-primary/50 bg-t-primary/5" : "border-t-border",
      )}
    >
      <span className="flex items-center gap-2 text-sm text-t-muted">
        <Icon className={cn("h-4 w-4", highlight && "text-t-primary")} aria-hidden />
        {label}
      </span>
      <span className="mt-2 font-display text-3xl font-bold tabular-nums text-t-ink">
        {value.toLocaleString()}
      </span>
      <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-t-primary">
        {action}
        <ArrowRight
          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </span>
    </Link>
  );
}
