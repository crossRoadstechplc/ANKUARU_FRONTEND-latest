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
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";

function greeting(): MessageKey {
  const hour = new Date().getHours();
  return hour < 12 ? "ov.morning" : hour < 17 ? "ov.afternoon" : "ov.evening";
}

/**
 * The trader's home, kept to what they act on: inquiries waiting for a reply,
 * their listings, and posting a new one. Detailed history lives on Activity.
 */
export function DashboardOverviewPage() {
  const { t, tx } = useLanguage();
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
        title={
          firstName
            ? t("ov.greetingName", { greeting: t(greeting()), name: firstName })
            : t(greeting())
        }
        subtitle={undefined}
        extra={
          <Link to="/dashboard/post-listing" search={{}} className={wsButton.primary}>
            <Plus className="h-4 w-4" aria-hidden />
            {t("nav.post")}
          </Link>
        }
      />

      <div className="space-y-6">
        {dashboard.isError && (
          <div className="space-y-2">
            <FormAlert message={t("ov.numbersFailed", { error: tx(dashboard.error.message) })} />
            <button
              type="button"
              onClick={() => void dashboard.refetch()}
              className={wsButton.link}
            >
              {t("common.retry")}
            </button>
          </div>
        )}

        {dashboard.isPending ? (
          <KpiGridSkeleton />
        ) : dashboard.summary ? (
          <section aria-label={t("ov.atGlance")} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile
              icon={MessageSquare}
              label={t("ov.waiting")}
              value={waiting}
              highlight={waiting > 0}
              to="/dashboard/inquiries"
              action={t("ov.replyNow")}
            />
            <StatTile
              icon={ClipboardList}
              label={t("ov.activeListings")}
              value={dashboard.summary.totals.active_listings}
              to="/dashboard/iois"
              action={t("ov.manageListings")}
            />
            <StatTile
              icon={Eye}
              label={t("ov.views")}
              value={totalViews}
              to="/dashboard/iois"
              action={t("ov.perListing")}
            />
            <StatTile
              icon={Inbox}
              label={t("ov.inquiries30")}
              value={dashboard.summary.totals.received}
              to="/dashboard/inquiries"
              action={t("ov.seeAllInquiries")}
            />
          </section>
        ) : null}

        <LatestAnnouncements />

        <WsCard
          title={t("ov.recentInquiries")}
          icon={MessageSquare}
          flush
          extra={
            <Link to="/dashboard/inquiries" className={wsButton.link}>
              {t("common.viewAll")}
            </Link>
          }
        >
          {inquiriesPending ? (
            <div className="p-5">
              <TableRowsSkeleton rows={4} label={t("inq.loading")} />
            </div>
          ) : (
            <RecentInquiries inquiries={inquiries} userId={user?.id} />
          )}
        </WsCard>

        <WsCard
          title={t("ov.yourListings")}
          icon={ClipboardList}
          flush
          extra={
            <Link to="/dashboard/iois" search={{}} className={wsButton.link}>
              {t("common.viewAll")}
            </Link>
          }
        >
          {isPending ? (
            <div className="p-5">
              <TableRowsSkeleton rows={3} label={t("ml.loading")} />
            </div>
          ) : rows.length === 0 ? (
            <div className="p-5">
              <EmptyHint
                icon={PackagePlus}
                title={t("ml.emptyTitle")}
                description={t("ml.emptyText")}
                action={
                  <Link to="/dashboard/post-listing" search={{}} className={emptyHintActionClass}>
                    {t("nav.post")}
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
        {formatNumber(value)}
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
