import {
  Check,
  ChevronLeft,
  ChevronRight,
  Mail,
  MailOpen,
  Phone,
  RotateCcw,
  UserRound,
} from "lucide-react";
import { useState } from "react";

import type { ContactMessage, ContactStatus } from "@/features/admin/api/contact.api";
import { AdminCard, AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { btnGhost, btnPrimary } from "@/features/admin/components/page/buttons";
import { FormDialog } from "@/features/admin/components/page/form-dialog";
import {
  pageButton,
  toolbarSelectClass,
} from "@/features/admin/components/tables/admin-data-table";
import {
  useContactMessages,
  useSetContactMessageStatus,
} from "@/features/admin/hooks/use-contact-messages";
import { pageNumbers } from "@/features/admin/lib/page-numbers";
import { FormAlert } from "@/features/auth/components/form-alert";
import { topicLabel } from "@/features/contact/data/topics";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import { EmptyHint } from "@/features/marketplace/components/empty-state";
import { cn } from "@/shared/lib/utils";
import { formatNumber } from "@/shared/i18n/translate";

const TABS: { id: ContactStatus; label: string }[] = [
  { id: "New", label: "New" },
  { id: "Handled", label: "Handled" },
];

/** Messages from the Contact us page; staff reply by email or phone, then mark them handled. */
export function ContactMessagesPage() {
  const [tab, setTab] = useState<ContactStatus>("New");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const messages = useContactMessages(tab);
  const setStatus = useSetContactMessageStatus();
  const items = messages.data ?? [];
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pageCount);
  const pageItems = items.slice((current - 1) * pageSize, current * pageSize);
  const viewing = items.find((message) => message.id === viewingId) ?? null;

  const changeStatus = (message: ContactMessage, status: ContactStatus) =>
    setStatus.mutate(
      { id: message.id, status },
      // It moves to the other tab, so close it.
      { onSuccess: () => setViewingId(null) },
    );

  return (
    <>
      <AdminPageHeader title="Contact messages" />
      {setStatus.error && (
        <div className="mb-4">
          <FormAlert message={setStatus.error.message} />
        </div>
      )}
      <div role="tablist" aria-label="Message status" className="mb-4 flex gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => {
              setTab(item.id);
              setPage(1);
            }}
            className={cn(
              "h-8 rounded-full border px-3 text-sm font-medium",
              tab === item.id
                ? "border-t-primary bg-t-primary text-[var(--t-on-primary)]"
                : "border-t-border text-t-ink hover:border-t-primary",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      <AdminCard
        title={tab === "New" ? "New messages" : "Handled messages"}
        {...(messages.isPending
          ? {}
          : { description: `${total} message${total === 1 ? "" : "s"}` })}
        flush
      >
        {messages.isError ? (
          <div className="p-4">
            <FormAlert message={`Messages could not be loaded: ${messages.error.message}`} />
          </div>
        ) : messages.isPending ? (
          <TableRowsSkeleton rows={4} label="Loading messages" />
        ) : total === 0 ? (
          <div className="p-5">
            <EmptyHint
              icon={tab === "New" ? MailOpen : Mail}
              title={tab === "New" ? "No new messages" : "Nothing handled yet"}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-b border-t-border text-t-muted">
                  <th className="font-medium">From</th>
                  <th className="font-medium">Topic</th>
                  <th className="font-medium">Contact</th>
                  <th className="font-medium">Message</th>
                  <th className="font-medium">Received</th>
                  <th className="text-right font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-t-border">
                {pageItems.map((message) => {
                  const isNew = message.status === "New";
                  const pending = setStatus.isPending && setStatus.variables?.id === message.id;
                  return (
                    <tr
                      key={message.id}
                      className="cursor-pointer hover:bg-t-bg/60"
                      onClick={() => setViewingId(message.id)}
                    >
                      <td className="max-w-[200px]">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setViewingId(message.id);
                          }}
                          className="block max-w-full truncate text-left font-medium text-t-ink hover:text-t-primary"
                        >
                          {message.name}
                        </button>
                        {(message.organisation || message.account_id) && (
                          <span className="block truncate text-xs text-t-muted">
                            {message.organisation ?? message.account_name ?? "Signed-in trader"}
                          </span>
                        )}
                      </td>
                      <td>
                        <span className="whitespace-nowrap rounded-full bg-t-primary/10 px-2 py-0.5 text-xs font-semibold text-t-primary">
                          {topicLabel(message.topic)}
                        </span>
                      </td>
                      <td className="max-w-[200px] text-xs">
                        {message.email && <span className="block truncate">{message.email}</span>}
                        {message.phone && (
                          <span className="block truncate text-t-muted">{message.phone}</span>
                        )}
                      </td>
                      <td className="max-w-[280px]">
                        <span className="block truncate text-t-ink/90">{message.message}</span>
                      </td>
                      <td className="whitespace-nowrap text-t-muted">
                        {formatDashDate(message.created_at)}
                      </td>
                      <td className="text-right" onClick={(event) => event.stopPropagation()}>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => changeStatus(message, isNew ? "Handled" : "New")}
                          className={isNew ? btnPrimary : btnGhost}
                        >
                          {isNew ? (
                            <Check className="h-3.5 w-3.5" aria-hidden />
                          ) : (
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                          )}
                          {isNew ? "Mark handled" : "Mark as new"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {total > 0 && (
          <div className="admin-table-bar flex flex-wrap items-center justify-end gap-x-4 gap-y-2 border-t border-t-border px-4 py-3 text-sm text-t-ink">
            <p className="tabular-nums text-t-ink/80">
              {(current - 1) * pageSize + 1}–{Math.min(current * pageSize, total)} of{" "}
              {formatNumber(total)} messages
            </p>
            <nav aria-label="Pagination" className="flex items-center gap-1">
              <button
                type="button"
                data-compact
                onClick={() => setPage(current - 1)}
                disabled={current <= 1}
                aria-label="Previous page"
                className={pageButton}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </button>
              {pageNumbers(current - 1, pageCount).map((index, position) =>
                index === null ? (
                  <span key={`gap-${position}`} className="px-1 text-t-muted" aria-hidden>
                    •••
                  </span>
                ) : (
                  <button
                    key={index}
                    type="button"
                    data-compact
                    onClick={() => setPage(index + 1)}
                    aria-current={index + 1 === current ? "page" : undefined}
                    aria-label={`Page ${index + 1}`}
                    className={cn(
                      pageButton,
                      index + 1 === current &&
                        "border border-t-primary font-medium text-t-primary hover:bg-t-surface",
                    )}
                  >
                    {index + 1}
                  </button>
                ),
              )}
              <button
                type="button"
                data-compact
                onClick={() => setPage(current + 1)}
                disabled={current >= pageCount}
                aria-label="Next page"
                className={pageButton}
              >
                <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            </nav>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
              className={cn(toolbarSelectClass, "min-w-0")}
            >
              {[10, 20, 50].map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          </div>
        )}
      </AdminCard>

      <FormDialog
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewingId(null)}
        title={viewing ? `Message from ${viewing.name}` : "Message"}
      >
        {viewing && (
          <MessageDetail
            message={viewing}
            pending={setStatus.isPending}
            onStatus={(status) => changeStatus(viewing, status)}
          />
        )}
      </FormDialog>
    </>
  );
}

function MessageDetail({
  message,
  pending,
  onStatus,
}: {
  message: ContactMessage;
  pending: boolean;
  onStatus: (status: ContactStatus) => void;
}) {
  const isNew = message.status === "New";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-t-primary/10 px-2.5 py-0.5 text-xs font-semibold text-t-primary">
          {topicLabel(message.topic)}
        </span>
        <span className="text-xs text-t-muted">
          {formatDashDate(message.created_at)}
          {message.handled_at && ` · handled ${formatDashDate(message.handled_at)}`}
        </span>
      </div>
      {message.organisation && <p className="text-sm text-t-muted">{message.organisation}</p>}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {message.email && (
          <a
            href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: your message to ANKUARU`)}`}
            className="inline-flex items-center gap-1.5 text-t-primary hover:underline"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden />
            {message.email}
          </a>
        )}
        {message.phone && (
          <a
            href={`tel:${message.phone.replace(/[^\d+]/g, "")}`}
            className="inline-flex items-center gap-1.5 text-t-primary hover:underline"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden />
            {message.phone}
          </a>
        )}
        {message.account_id && (
          <span className="inline-flex items-center gap-1.5 text-t-muted">
            <UserRound className="h-3.5 w-3.5" aria-hidden />
            Signed in as {message.account_name ?? "a trader"}
          </span>
        )}
      </div>
      <p className="whitespace-pre-line rounded-lg bg-t-bg px-3 py-2 text-sm leading-6 text-t-ink">
        {message.message}
      </p>
      <div className="flex justify-end">
        <button
          type="button"
          disabled={pending}
          onClick={() => onStatus(isNew ? "Handled" : "New")}
          className={cn(isNew ? btnPrimary : btnGhost, "h-9 px-4")}
        >
          {isNew ? (
            <Check className="h-4 w-4" aria-hidden />
          ) : (
            <RotateCcw className="h-4 w-4" aria-hidden />
          )}
          {isNew ? "Mark handled" : "Mark as new"}
        </button>
      </div>
    </div>
  );
}
