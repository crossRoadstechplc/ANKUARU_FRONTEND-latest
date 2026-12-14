import { getRouteApi, Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ClipboardList,
  ExternalLink,
  MessageSquare,
  SearchX,
  UserRound,
} from "lucide-react";

import { useSession } from "@/features/auth/hooks/use-session";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import {
  Avatar,
  PageHeader,
  StatusTag,
  statusLabel,
  WsCard,
} from "@/features/dashboard/components/ui/workspace";
import { wsButton } from "@/features/dashboard/components/ui/workspace-styles";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import {
  counterpartName,
  INQUIRY_STATUSES,
  inquiryProduct,
  useInquiryStatus,
  useMyInquiries,
} from "@/features/dashboard/hooks/use-trader-desk";
import type { InquiryStatus } from "@/features/marketplace/api/marketplace.api";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import { cn } from "@/shared/lib/utils";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";

const route = getRouteApi("/dashboard/inquiries_/$inquiryId");



/** The next step forward from each status, offered as the main action. */
const NEXT: Partial<Record<InquiryStatus, { status: InquiryStatus; label: MessageKey }>> = {
  New: { status: "Responded", label: "inq.markResponded" },
  Responded: { status: "Resolved", label: "inq.markResolved" },
  Resolved: { status: "Closed", label: "inq.closeInquiry" },
};

/** One inquiry: where it stands, the message, who it is with and what it is about. */
export function InquiryDetailPage() {
  const { t, tx } = useLanguage();
  const { inquiryId } = route.useParams();
  const { user } = useSession();
  const { inquiries, isPending } = useMyInquiries();
  const statusChange = useInquiryStatus();
  const inquiry = inquiries.find((item) => item.id === inquiryId);
  const back = { to: "/dashboard/inquiries", label: t("inq.back") };

  if (isPending) {
    return (
      <>
        <PageHeader title={t("inq.inquiry")} back={back} />
        <WsCard>
          <TableRowsSkeleton rows={4} label={t("inq.loadingOne")} />
        </WsCard>
      </>
    );
  }

  if (!inquiry) {
    return (
      <>
        <PageHeader title={t("inq.inquiry")} back={back} />
        <WsCard>
          <EmptyHint
            icon={SearchX}
            title={t("inq.notFound")}
            description={t("inq.notFoundText")}
            action={
              <Link to="/dashboard/inquiries" className={emptyHintActionClass}>
                {t("inq.all")}
              </Link>
            }
          />
        </WsCard>
      </>
    );
  }

  const incoming = inquiry.seller_id === user?.id;
  const name = counterpartName(inquiry, user?.id);
  const product = inquiryProduct(inquiry) ?? t("inq.listing");
  const current = INQUIRY_STATUSES.indexOf(inquiry.status);
  const next = NEXT[inquiry.status];
  const setStatus = (status: InquiryStatus) => statusChange.mutate({ id: inquiry.id, status });

  return (
    <>
      <PageHeader
        back={back}
        title={
          <span className="flex items-center gap-3">
            {inquiry.listing_reference ?? t("inq.inquiry")}
            <StatusTag status={inquiry.status} />
          </span>
        }
        subtitle={t(incoming ? "inq.receivedFrom" : "inq.sentTo", { name, date: formatDashDate(inquiry.created_at) })}
        extra={
          <>
            {inquiry.status !== "Closed" && next?.status !== "Closed" && (
              <button
                type="button"
                disabled={statusChange.isPending}
                onClick={() => setStatus("Closed")}
                className={wsButton.default}
              >
                {t("common.close")}
              </button>
            )}
            {next ? (
              <button
                type="button"
                disabled={statusChange.isPending}
                onClick={() => setStatus(next.status)}
                className={wsButton.primary}
              >
                <Check className="h-4 w-4" aria-hidden /> {t(next.label)}
              </button>
            ) : (
              <button
                type="button"
                disabled={statusChange.isPending}
                onClick={() => setStatus("New")}
                className={wsButton.default}
              >
                {t("inq.reopen")}
              </button>
            )}
          </>
        }
      />
      {statusChange.error && (
        <p className="mb-4 text-sm text-red-600" role="alert">
          {tx(statusChange.error.message)}
        </p>
      )}

      <div className="space-y-6">
        <WsCard>
          <ol aria-label={t("inq.progress")} className="grid gap-4 sm:grid-cols-4">
            {INQUIRY_STATUSES.map((status, index) => {
              const done = index < current;
              const active = index === current;
              return (
                <li
                  key={status}
                  aria-current={active ? "step" : undefined}
                  className="flex items-center gap-3 sm:flex-col sm:items-start"
                >
                  <div className="flex w-full items-center gap-3">
                    <span
                      className={cn(
                        "grid h-8 w-8 shrink-0 place-items-center rounded-full border text-sm font-medium",
                        done && "border-t-primary bg-t-surface text-t-primary",
                        active && "border-t-primary bg-t-primary text-white",
                        !done && !active && "border-t-border text-t-muted",
                      )}
                    >
                      {done ? <Check className="h-4 w-4" aria-hidden /> : index + 1}
                    </span>
                    {index < INQUIRY_STATUSES.length - 1 && (
                      <span
                        aria-hidden
                        className={cn(
                          "hidden h-px flex-1 sm:block",
                          done ? "bg-t-primary" : "bg-t-border",
                        )}
                      />
                    )}
                  </div>
                  <div>
                    <p
                      className={cn(
                        "text-sm",
                        active ? "font-semibold text-t-ink" : done ? "text-t-ink" : "text-t-muted",
                      )}
                    >
                      {statusLabel(status)}
                    </p>
                    <p className="text-xs text-t-muted">{t(`inq.hint.${status}`)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </WsCard>

        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <WsCard title={t("inq.message")} icon={MessageSquare}>
            <div className="flex gap-3">
              <Avatar name={incoming ? name : (user?.display_name ?? t("inq.you"))} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 text-sm">
                  <span className="font-medium text-t-ink">{incoming ? name : t("inq.you")}</span>
                  <span className="text-xs text-t-muted">{formatDashDate(inquiry.created_at)}</span>
                </p>
                <p className="mt-2 whitespace-pre-line rounded-lg bg-t-bg p-4 text-sm leading-6 text-t-ink">
                  {inquiry.message}
                </p>
              </div>
            </div>
          </WsCard>

          <div className="space-y-6">
            <WsCard title={incoming ? t("inq.buyer") : t("inq.seller")} icon={UserRound}>
              <div className="flex items-center gap-3">
                <Avatar name={name} className="h-11 w-11 text-sm" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-t-ink">{name}</p>
                  <p className="flex items-center gap-1 text-xs text-t-muted">
                    {incoming ? (
                      <ArrowDownLeft className="h-3 w-3" aria-hidden />
                    ) : (
                      <ArrowUpRight className="h-3 w-3" aria-hidden />
                    )}
                    {incoming ? t("inq.contactedYou") : t("inq.youContacted")}
                  </p>
                </div>
              </div>
            </WsCard>

            <WsCard title={t("inq.listing")} icon={ClipboardList}>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-t-muted">{t("common.product")}</dt>
                  <dd className="text-right font-medium text-t-ink">{product}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-t-muted">{t("inq.reference")}</dt>
                  <dd className="text-right text-t-ink">{inquiry.listing_reference ?? "—"}</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-t-border pt-4">
                <Link
                  to="/explore/offers/$postId"
                  params={{ postId: inquiry.listing_id }}
                  className={wsButton.default}
                >
                  <ExternalLink className="h-4 w-4" aria-hidden /> {t("ml.viewOnMarket")}
                </Link>
                {incoming && (
                  <Link
                    to="/dashboard/iois"
                    search={{ listing: inquiry.listing_id }}
                    className={wsButton.default}
                  >
                    {t("inq.openInListings")}
                  </Link>
                )}
              </div>
            </WsCard>
          </div>
        </div>
      </div>
    </>
  );
}
