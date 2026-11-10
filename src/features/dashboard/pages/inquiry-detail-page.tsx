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

const route = getRouteApi("/dashboard/inquiries_/$inquiryId");

const STEP_HINTS: Record<InquiryStatus, string> = {
  New: "Waiting for a reply",
  Responded: "In conversation",
  Resolved: "Agreed",
  Closed: "Finished",
};

/** The next step forward from each status, offered as the main action. */
const NEXT: Partial<Record<InquiryStatus, { status: InquiryStatus; label: string }>> = {
  New: { status: "Responded", label: "Mark as responded" },
  Responded: { status: "Resolved", label: "Mark as resolved" },
  Resolved: { status: "Closed", label: "Close inquiry" },
};

/** One inquiry: where it stands, the message, who it is with and what it is about. */
export function InquiryDetailPage() {
  const { inquiryId } = route.useParams();
  const { user } = useSession();
  const { inquiries, isPending } = useMyInquiries();
  const statusChange = useInquiryStatus();
  const inquiry = inquiries.find((item) => item.id === inquiryId);
  const back = { to: "/dashboard/inquiries", label: "Back to inquiries" };

  if (isPending) {
    return (
      <>
        <PageHeader title="Inquiry" back={back} />
        <WsCard>
          <TableRowsSkeleton rows={4} label="Loading inquiry" />
        </WsCard>
      </>
    );
  }

  if (!inquiry) {
    return (
      <>
        <PageHeader title="Inquiry" back={back} />
        <WsCard>
          <EmptyHint
            icon={SearchX}
            title="Inquiry not found"
            description="It may have been removed, or it belongs to another account."
            action={
              <Link to="/dashboard/inquiries" className={emptyHintActionClass}>
                All inquiries
              </Link>
            }
          />
        </WsCard>
      </>
    );
  }

  const incoming = inquiry.seller_id === user?.id;
  const name = counterpartName(inquiry, user?.id);
  const product = inquiryProduct(inquiry) ?? "Listing";
  const current = INQUIRY_STATUSES.indexOf(inquiry.status);
  const next = NEXT[inquiry.status];
  const setStatus = (status: InquiryStatus) => statusChange.mutate({ id: inquiry.id, status });

  return (
    <>
      <PageHeader
        back={back}
        title={
          <span className="flex items-center gap-3">
            {inquiry.listing_reference ?? "Inquiry"}
            <StatusTag status={inquiry.status} />
          </span>
        }
        subtitle={`${incoming ? "Received from" : "Sent to"} ${name} · ${formatDashDate(inquiry.created_at)}`}
        extra={
          <>
            {inquiry.status !== "Closed" && next?.status !== "Closed" && (
              <button
                type="button"
                disabled={statusChange.isPending}
                onClick={() => setStatus("Closed")}
                className={wsButton.default}
              >
                Close
              </button>
            )}
            {next ? (
              <button
                type="button"
                disabled={statusChange.isPending}
                onClick={() => setStatus(next.status)}
                className={wsButton.primary}
              >
                <Check className="h-4 w-4" aria-hidden /> {next.label}
              </button>
            ) : (
              <button
                type="button"
                disabled={statusChange.isPending}
                onClick={() => setStatus("New")}
                className={wsButton.default}
              >
                Reopen
              </button>
            )}
          </>
        }
      />
      {statusChange.error && (
        <p className="mb-4 text-sm text-red-600" role="alert">
          {statusChange.error.message}
        </p>
      )}

      <div className="space-y-6">
        <WsCard>
          <ol aria-label="Inquiry progress" className="grid gap-4 sm:grid-cols-4">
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
                      {status}
                    </p>
                    <p className="text-xs text-t-muted">{STEP_HINTS[status]}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </WsCard>

        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <WsCard title="Message" icon={MessageSquare}>
            <div className="flex gap-3">
              <Avatar name={incoming ? name : (user?.display_name ?? "You")} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 text-sm">
                  <span className="font-medium text-t-ink">{incoming ? name : "You"}</span>
                  <span className="text-xs text-t-muted">{formatDashDate(inquiry.created_at)}</span>
                </p>
                <p className="mt-2 whitespace-pre-line rounded-lg bg-t-bg p-4 text-sm leading-6 text-t-ink">
                  {inquiry.message}
                </p>
              </div>
            </div>
          </WsCard>

          <div className="space-y-6">
            <WsCard title={incoming ? "Buyer" : "Seller"} icon={UserRound}>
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
                    {incoming ? "Contacted you" : "You contacted them"}
                  </p>
                </div>
              </div>
            </WsCard>

            <WsCard title="Listing" icon={ClipboardList}>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-t-muted">Product</dt>
                  <dd className="text-right font-medium text-t-ink">{product}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-t-muted">Reference</dt>
                  <dd className="text-right text-t-ink">{inquiry.listing_reference ?? "—"}</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-t-border pt-4">
                <Link
                  to="/explore/offers/$postId"
                  params={{ postId: inquiry.listing_id }}
                  className={wsButton.default}
                >
                  <ExternalLink className="h-4 w-4" aria-hidden /> View on market
                </Link>
                {incoming && (
                  <Link
                    to="/dashboard/iois"
                    search={{ listing: inquiry.listing_id }}
                    className={wsButton.default}
                  >
                    Open in my listings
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
