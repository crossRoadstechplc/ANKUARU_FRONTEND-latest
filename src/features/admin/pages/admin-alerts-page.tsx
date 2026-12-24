import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { LoaderCircle, MessageSquareText, RotateCcw, Send } from "lucide-react";
import { useState } from "react";

import {
  fetchAlerts,
  fetchAlertSummary,
  retryAlert,
  type AlertChannel,
  type AlertDelivery,
  type AlertStatus,
} from "@/features/admin/api/negotiation.api";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { btnGhost } from "@/features/admin/components/page/buttons";
import {
  AdminDataTable,
  toolbarSelectClass,
  type AdminColumnDef,
} from "@/features/admin/components/tables/admin-data-table";
import { IconAction, StatusDot, type Tone } from "@/features/admin/components/tables/table-cells";
import { FormAlert } from "@/features/auth/components/form-alert";
import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { queryKeys } from "@/shared/api/query-keys";
import { dateFormat } from "@/shared/i18n/translate";
import { cn } from "@/shared/lib/utils";

const when = dateFormat({ dateStyle: "medium", timeStyle: "short" });
const TONE: Record<AlertStatus, Tone> = {
  pending: "info",
  sent: "good",
  failed: "bad",
  skipped: "neutral",
};
const STATUS_LABEL: Record<AlertStatus, string> = {
  pending: "Waiting",
  sent: "Sent",
  failed: "Failed",
  skipped: "Skipped",
};
const CHANNEL_LABEL: Record<AlertChannel, string> = { sms: "SMS", telegram: "Telegram" };
const eventLabel = (event: string) =>
  event.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());

function RetryButton({ alert }: { alert: AlertDelivery }) {
  const queryClient = useQueryClient();
  const retry = useMutation({
    mutationFn: () => retryAlert(alert.id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["admin", "alerts"] }),
  });
  if (alert.status !== "failed" && alert.status !== "skipped") return null;
  return (
    <IconAction
      icon={RotateCcw}
      label={`Send the alert to ${alert.account_name ?? "this trader"} again`}
      title="Send again"
      busy={retry.isPending}
      onClick={() => retry.mutate()}
    />
  );
}

const column = createColumnHelper<AlertDelivery>();
const columns: AdminColumnDef<AlertDelivery>[] = [
  column.accessor("created_at", {
    header: "Queued",
    cell: (info) => (
      <span className="whitespace-nowrap text-t-muted">
        {when.format(new Date(info.getValue()))}
      </span>
    ),
  }),
  column.accessor((row) => row.account_name ?? "", {
    id: "trader",
    header: "Trader",
    cell: ({ row: { original: r } }) => (
      <div className="min-w-0">
        <Link
          to="/admin/users/$userId"
          params={{ userId: r.account_id }}
          className="block truncate font-medium text-t-ink hover:text-t-primary hover:underline"
        >
          {r.account_name ?? "Unknown trader"}
        </Link>
        {r.phone && <p className="font-mono text-xs text-t-muted">{r.phone}</p>}
      </div>
    ),
  }),
  column.accessor("channel", {
    header: "Channel",
    cell: ({ row: { original: r } }) => (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
        {r.channel === "sms" ? (
          <MessageSquareText className="h-3.5 w-3.5 text-t-muted" aria-hidden />
        ) : (
          <Send className="h-3.5 w-3.5 text-t-muted" aria-hidden />
        )}
        {CHANNEL_LABEL[r.channel]}
      </span>
    ),
  }),
  column.accessor("title", {
    header: "Alert",
    cell: ({ row: { original: r } }) => (
      <div className="min-w-0 max-w-[20rem]">
        <p className="truncate text-t-ink">{r.title}</p>
        <p className="truncate text-xs text-t-muted">{eventLabel(r.event)}</p>
      </div>
    ),
  }),
  column.accessor("status", {
    header: "Status",
    cell: ({ row: { original: r } }) => (
      <div className="min-w-0 max-w-[16rem]">
        <StatusDot status={STATUS_LABEL[r.status]} tone={TONE[r.status]} />
        {r.status === "sent" && r.sent_at && (
          <p className="mt-0.5 text-xs text-t-muted">{when.format(new Date(r.sent_at))}</p>
        )}
        {r.status !== "sent" && r.last_error && (
          <p className="mt-0.5 truncate text-xs text-t-muted" title={r.last_error}>
            {r.last_error}
          </p>
        )}
        {r.status === "pending" && r.attempts > 0 && (
          <p className="mt-0.5 text-xs text-t-muted">
            Try {r.attempts + 1} at {when.format(new Date(r.next_attempt_at))}
          </p>
        )}
      </div>
    ),
  }),
  column.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <RetryButton alert={row.original} />,
  }),
];

function Summary() {
  const summary = useQuery({ queryKey: queryKeys.admin.alertSummary, queryFn: fetchAlertSummary });
  const data = summary.data;
  const count = (channel: AlertChannel, status: AlertStatus) =>
    data?.counts.find((row) => row.channel === channel && row.status === status)?.count ?? 0;
  return (
    <div className="mb-5 grid gap-5 md:grid-cols-2">
      {(["sms", "telegram"] as const).map((channel) => (
        <DashPanel key={channel} title={CHANNEL_LABEL[channel]}>
          <p className="text-sm">
            {!data ? (
              <span className="text-t-muted">Loading…</span>
            ) : data.channels[channel] ? (
              <span className="font-semibold text-t-success">Sending from this server</span>
            ) : (
              <span className="font-semibold text-amber-700">
                {channel === "sms"
                  ? "Off: no SMS gateway is set (GEEZ_TOKEN, or SMS_DELIVERY_URL and SMS_DELIVERY_TOKEN)."
                  : "Off: no Telegram bot is set (TELEGRAM_BOT_TOKEN)."}
              </span>
            )}
          </p>
          <dl className="mt-3 grid grid-cols-4 gap-2 text-center">
            {(["sent", "pending", "failed", "skipped"] as const).map((status) => (
              <div key={status} className="rounded-lg bg-t-bg px-2 py-2">
                <dt className="text-xs text-t-ink">{STATUS_LABEL[status]}</dt>
                <dd className="text-lg font-semibold tabular-nums text-t-ink">
                  {count(channel, status)}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-t-ink/80">Last seven days.</p>
        </DashPanel>
      ))}
    </div>
  );
}

/**
 * The SMS and Telegram alert log, newest first: who was alerted about what,
 * and whether it went out. Alert bodies and full phone numbers are not shown.
 */
export function AdminAlertsPage() {
  const [status, setStatus] = useState<AlertStatus | "all">("all");
  const [channel, setChannel] = useState<AlertChannel | "all">("all");
  const log = useInfiniteQuery({
    queryKey: queryKeys.admin.alerts({ status, channel }),
    queryFn: ({ pageParam }) => fetchAlerts({ status, channel }, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
  });
  const rows = log.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <>
      <AdminPageHeader
        title="Alerts"
        description="Text and Telegram alerts about messages, quotations, offers and orders. What sends is set in Settings."
      />
      <Summary />
      {log.error && (
        <div className="mb-4">
          <FormAlert message={`Alerts could not be loaded: ${log.error.message}`} />
        </div>
      )}
      <AdminDataTable
        ariaLabel="Alert log"
        title="Alert log"
        itemNoun="alerts"
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        loading={log.isPending}
        onRefresh={() => void log.refetch()}
        emptyMessage="No alerts yet."
        search={{
          placeholder: "Search traders or alerts",
          text: (row) =>
            [row.account_name, row.phone, row.title, row.event, row.last_error]
              .filter(Boolean)
              .join(" "),
        }}
        filters={
          <>
            <select
              aria-label="Status"
              value={status}
              onChange={(event) => setStatus(event.target.value as AlertStatus | "all")}
              className={toolbarSelectClass}
            >
              <option value="all">Every status</option>
              {(Object.keys(STATUS_LABEL) as AlertStatus[]).map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABEL[value]}
                </option>
              ))}
            </select>
            <select
              aria-label="Channel"
              value={channel}
              onChange={(event) => setChannel(event.target.value as AlertChannel | "all")}
              className={toolbarSelectClass}
            >
              <option value="all">Both channels</option>
              <option value="sms">SMS</option>
              <option value="telegram">Telegram</option>
            </select>
          </>
        }
      />
      {log.hasNextPage && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => void log.fetchNextPage()}
            disabled={log.isFetchingNextPage}
            className={cn(btnGhost, "h-10 border border-t-border px-4 text-sm text-t-ink")}
          >
            {log.isFetchingNextPage && (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
            )}
            Load older alerts
          </button>
        </div>
      )}
    </>
  );
}
