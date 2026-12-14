import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Eye,
  MessageSquare,
  MoreHorizontal,
  Search,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { useSession } from "@/features/auth/hooks/use-session";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import {
  Avatar,
  PageHeader,
  Segmented,
  StatusTag,
  statusLabel,
  WsCard,
} from "@/features/dashboard/components/ui/workspace";
import { wsButton, wsInput } from "@/features/dashboard/components/ui/workspace-styles";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import {
  counterpartName,
  INQUIRY_STATUSES,
  inquiryProduct,
  useInquiryStatus,
  useMyInquiries,
} from "@/features/dashboard/hooks/use-trader-desk";
import {
  subscribeToRealtime,
  type InquiryStatus,
  type InquiryWithContext,
} from "@/features/marketplace/api/marketplace.api";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { queryKeys } from "@/shared/api/query-keys";
import { downloadCsv, toCsv } from "@/shared/lib/csv";
import { useLanguage } from "@/shared/i18n/use-language";
import { formatNumber } from "@/shared/i18n/translate";

export function InquiriesPage() {
  const { t, tx } = useLanguage();
  const { user } = useSession();
  const { inquiries, isPending, error } = useMyInquiries();
  const queryClient = useQueryClient();
  const statusChange = useInquiryStatus();
  const [view, setView] = useState<"received" | "sent">("received");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | InquiryStatus>("all");

  // Pushed events carry the bare inquiry, so reload the list to get its context.
  useEffect(
    () =>
      subscribeToRealtime((event) => {
        if (event.event_type !== "inquiry.created") return;
        void queryClient.invalidateQueries({ queryKey: queryKeys.me.inquiries });
        void queryClient.invalidateQueries({ queryKey: queryKeys.me.dashboardAll });
      }),
    [queryClient],
  );

  const received = inquiries.filter((item) => item.seller_id === user?.id);
  const sent = inquiries.filter((item) => item.buyer_id === user?.id);
  const directional = view === "received" ? received : sent;
  const needle = query.trim().toLocaleLowerCase();
  const shown = useMemo(
    () =>
      directional.filter((inquiry) => {
        const text = [
          counterpartName(inquiry, user?.id),
          inquiry.listing_reference,
          inquiryProduct(inquiry),
          inquiry.message,
        ]
          .join(" ")
          .toLocaleLowerCase();
        return (
          (!needle || text.includes(needle)) && (status === "all" || inquiry.status === status)
        );
      }),
    [directional, needle, status, user?.id],
  );
  const filtered = needle !== "" || status !== "all";

  const exportCsv = () =>
    downloadCsv(
      `inquiries-${view}.csv`,
      toCsv(shown, [
        {
          header: view === "received" ? t("inq.from") : t("inq.to"),
          value: (row) => counterpartName(row, user?.id),
        },
        { header: t("inq.listing"), value: (row) => row.listing_reference },
        { header: t("common.product"), value: (row) => inquiryProduct(row) },
        { header: t("inq.message"), value: (row) => row.message },
        { header: t("common.status"), value: (row) => row.status },
        { header: t("common.date"), value: (row) => row.created_at },
      ]),
    );

  return (
    <>
      <PageHeader
        title={t("dash.nav.inquiries")}
        subtitle={undefined}
        extra={
          <button
            type="button"
            onClick={exportCsv}
            disabled={shown.length === 0}
            className={wsButton.default}
          >
            <Download className="h-4 w-4" aria-hidden /> {t("common.export")}
          </button>
        }
      />

      <WsCard flush>
        <div className="flex flex-col gap-3 border-b border-t-border p-4 lg:flex-row lg:items-center">
          <Segmented
            label={t("inq.direction")}
            value={view}
            onChange={setView}
            options={[
              { value: "received", label: t("inq.received", { count: formatNumber(received.length) }), icon: ArrowDownLeft },
              { value: "sent", label: t("inq.sent", { count: formatNumber(sent.length) }), icon: ArrowUpRight },
            ]}
          />
          <div className="flex flex-1 flex-col gap-2 sm:flex-row lg:justify-end">
            <label className="relative sm:w-72">
              <span className="sr-only">{t("inq.search")}</span>
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-t-muted"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("inq.searchPlaceholder")}
                className={`${wsInput} w-full pl-8`}
              />
            </label>
            <label>
              <span className="sr-only">{t("ml.filterByStatus")}</span>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as "all" | InquiryStatus)}
                className={`${wsInput} w-full sm:w-40`}
              >
                <option value="all">{t("inq.allStatuses")}</option>
                {INQUIRY_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {statusLabel(value)}
                  </option>
                ))}
              </select>
            </label>
            {filtered && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setStatus("all");
                }}
                className={wsButton.default}
              >
                <X className="h-4 w-4" aria-hidden /> {t("common.reset")}
              </button>
            )}
          </div>
        </div>

        {isPending ? (
          <div className="p-5">
            <TableRowsSkeleton rows={4} label={t("inq.loading")} />
          </div>
        ) : error ? (
          <p className="p-8 text-center text-sm font-medium text-red-600" role="alert">
            {tx(error.message)}
          </p>
        ) : directional.length === 0 ? (
          <div className="p-5">
            <EmptyHint
              icon={MessageSquare}
              title={view === "received" ? t("inq.noneYet") : t("inq.noneSent")}
              description={
                view === "received" ? t("inq.noneYetText") : t("inq.noneSentText")
              }
              action={
                <Link to="/explore/offers" className={emptyHintActionClass}>
                  {t("dash.browseMarket")}
                </Link>
              }
            />
          </div>
        ) : shown.length === 0 ? (
          <p className="p-10 text-center text-sm text-t-muted">{t("inq.noMatch")}</p>
        ) : (
          <InquiriesTable
            rows={shown}
            userId={user?.id}
            incoming={view === "received"}
            saving={statusChange.isPending}
            onStatus={(id, next) => statusChange.mutate({ id, status: next })}
          />
        )}
        {statusChange.error && (
          <p className="border-t border-t-border px-5 py-3 text-sm text-red-600" role="alert">
            {tx(statusChange.error.message)}
          </p>
        )}
      </WsCard>
    </>
  );
}

function InquiriesTable({
  rows,
  userId,
  incoming,
  saving,
  onStatus,
}: {
  rows: InquiryWithContext[];
  userId: string | undefined;
  incoming: boolean;
  saving: boolean;
  onStatus: (id: string, status: InquiryStatus) => void;
}) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  return (
    <div className="overflow-x-auto">
      <table className="ws-table responsive-table w-full min-w-[820px] text-left text-sm">
        <thead>
          <tr className="text-xs text-t-muted">
            <th className="px-5 py-3 font-medium">{incoming ? t("inq.from") : t("inq.to")}</th>
            <th className="px-3 py-3 font-medium">{t("inq.listing")}</th>
            <th className="px-3 py-3 font-medium">{t("inq.message")}</th>
            <th className="px-3 py-3 font-medium">{t("common.status")}</th>
            <th className="px-3 py-3 text-right font-medium">{t("common.date")}</th>
            <th className="px-5 py-3 text-right font-medium">
              <span className="sr-only">{t("common.actions")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((inquiry) => {
            const name = counterpartName(inquiry, userId);
            const detail = {
              to: "/dashboard/inquiries/$inquiryId",
              params: { inquiryId: inquiry.id },
            } as const;
            return (
              <tr key={inquiry.id} className="cursor-pointer" onClick={() => void navigate(detail)}>
                <td data-label={incoming ? t("inq.from") : t("inq.to")} className="px-5 py-3">
                  <Link
                    {...detail}
                    onClick={(event) => event.stopPropagation()}
                    className="flex items-center gap-2.5 font-medium text-t-ink hover:text-t-primary"
                  >
                    <Avatar name={name} />
                    <span className="truncate">{incoming ? t("inq.fromName", { name }) : t("inq.toName", { name })}</span>
                  </Link>
                </td>
                <td data-label={t("inq.listing")} className="px-3 py-3">
                  <span className="block truncate text-t-ink">
                    {inquiryProduct(inquiry) ?? t("inq.listing")}
                  </span>
                  <span className="block truncate text-xs text-t-muted">
                    {inquiry.listing_reference}
                  </span>
                </td>
                <td data-label={t("inq.message")} className="max-w-[18rem] px-3 py-3">
                  <span className="line-clamp-2 text-t-ink/80">{inquiry.message}</span>
                </td>
                <td data-label={t("common.status")} className="px-3 py-3">
                  <StatusTag status={inquiry.status} />
                </td>
                <td
                  data-label={t("common.date")}
                  className="whitespace-nowrap px-3 py-3 text-right text-xs text-t-muted"
                >
                  {formatDashDate(inquiry.created_at)}
                </td>
                <td
                  data-label={t("common.actions")}
                  className="px-5 py-3 text-right"
                  onClick={(event) => event.stopPropagation()}
                >
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label={t(incoming ? "inq.actionsFrom" : "inq.actionsTo", { name })}
                      disabled={saving}
                      className="inline-grid h-8 w-8 place-items-center rounded-md text-t-muted hover:bg-t-bg hover:text-t-ink disabled:opacity-50"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="theme-digital trader-console w-48">
                      <DropdownMenuItem asChild>
                        <Link {...detail}>
                          <Eye className="h-4 w-4" aria-hidden /> {t("inq.viewDetails")}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel className="text-xs font-normal text-t-muted">
                        {t("inq.setStatus")}
                      </DropdownMenuLabel>
                      {INQUIRY_STATUSES.map((value) => (
                        <DropdownMenuItem
                          key={value}
                          disabled={value === inquiry.status}
                          onSelect={() => onStatus(inquiry.id, value)}
                        >
                          <StatusTag status={value} />
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
