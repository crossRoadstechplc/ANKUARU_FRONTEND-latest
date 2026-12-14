import { ChevronLeft, ChevronRight, Megaphone, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import type {
  Announcement,
  AnnouncementAudience,
  AnnouncementInput,
} from "@/features/admin/api/announcements.api";
import { Field, inputClass } from "@/features/admin/components/demo-ui";
import { AdminCard, AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { btnGhostDanger } from "@/features/admin/components/page/buttons";
import {
  FormDialog,
  FormDialogActions,
  NewButton,
} from "@/features/admin/components/page/form-dialog";
import {
  pageButton,
  toolbarSelectClass,
} from "@/features/admin/components/tables/admin-data-table";
import { pageNumbers } from "@/features/admin/lib/page-numbers";
import {
  useAnnouncements,
  usePublishAnnouncement,
  useWithdrawAnnouncement,
} from "@/features/admin/hooks/use-announcements";
import { FormAlert } from "@/features/auth/components/form-alert";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import { EmptyHint } from "@/features/marketplace/components/empty-state";
import { cn } from "@/shared/lib/utils";
import { formatNumber } from "@/shared/i18n/translate";

const AUDIENCES: { id: AnnouncementAudience; label: string }[] = [
  { id: "all", label: "All traders" },
  { id: "buyers", label: "Buyers" },
  { id: "sellers", label: "Sellers" },
  { id: "verified", label: "Verified traders" },
];

const audienceLabel = (id: AnnouncementAudience) =>
  AUDIENCES.find((audience) => audience.id === id)?.label ?? id;

const EMPTY: AnnouncementInput = { title: "", body: "", audience: "all", link: "" };

/** Announcements to traders: they arrive in each recipient's notification bell. */
export function AnnouncementsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const announcements = useAnnouncements(page, pageSize);
  const withdraw = useWithdrawAnnouncement();
  const [composing, setComposing] = useState(false);
  const [viewing, setViewing] = useState<Announcement | null>(null);
  const [sent, setSent] = useState<Announcement | null>(null);
  const items = announcements.data?.items ?? [];
  const total = announcements.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  // A withdrawal can empty the last page: step back to one that exists.
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  const confirmWithdraw = (item: Announcement) => {
    if (
      window.confirm(
        `Withdraw "${item.title}"? It will be removed from ${item.recipients} trader notification${item.recipients === 1 ? "" : "s"}.`,
      )
    ) {
      withdraw.mutate(item.id, { onSuccess: () => setViewing(null) });
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Announcements"
        count={announcements.isPending ? undefined : total}
        actions={<NewButton label="New announcement" onClick={() => setComposing(true)} />}
      />
      {sent && (
        <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          &ldquo;{sent.title}&rdquo; was sent to {formatNumber(sent.recipients)} trader
          {sent.recipients === 1 ? "" : "s"}.
        </p>
      )}
      {withdraw.error && (
        <div className="mb-4">
          <FormAlert message={withdraw.error.message} />
        </div>
      )}
      <AdminCard title="Sent announcements" flush>
        {announcements.isError ? (
          <div className="p-4">
            <FormAlert
              message={`Announcements could not be loaded: ${announcements.error.message}`}
            />
          </div>
        ) : announcements.isPending ? (
          <TableRowsSkeleton rows={4} label="Loading announcements" />
        ) : items.length === 0 ? (
          <div className="p-5">
            <EmptyHint icon={Megaphone} title="No announcements yet" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-t-border text-t-muted">
                  <th className="font-medium">Announcement</th>
                  <th className="font-medium">Audience</th>
                  <th className="text-right font-medium">Sent to</th>
                  <th className="text-right font-medium">Read</th>
                  <th className="font-medium">Date</th>
                  <th className="font-medium">By</th>
                  <th className="text-right font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-t-border">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="cursor-pointer hover:bg-t-bg/60"
                    onClick={() => setViewing(item)}
                  >
                    <td className="max-w-[360px]">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setViewing(item);
                        }}
                        className="block max-w-full truncate text-left font-medium text-t-ink hover:text-t-primary"
                      >
                        {item.title}
                      </button>
                      <span className="block truncate text-xs text-t-muted">{item.body}</span>
                    </td>
                    <td>
                      <span className="whitespace-nowrap rounded-full bg-t-primary/10 px-2 py-0.5 text-xs font-semibold text-t-primary">
                        {audienceLabel(item.audience)}
                      </span>
                    </td>
                    <td className="text-right tabular-nums">{formatNumber(item.recipients)}</td>
                    <td className="whitespace-nowrap text-right tabular-nums">
                      {formatNumber(item.read_count)}
                      <span className="ml-1 text-xs text-t-muted">({readShare(item)})</span>
                    </td>
                    <td className="whitespace-nowrap text-t-muted">
                      {formatDashDate(item.created_at)}
                    </td>
                    <td className="max-w-[160px] truncate text-t-muted">{item.author ?? "—"}</td>
                    <td className="text-right" onClick={(event) => event.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => confirmWithdraw(item)}
                        disabled={withdraw.isPending && withdraw.variables === item.id}
                        className={btnGhostDanger}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        {withdraw.isPending && withdraw.variables === item.id
                          ? "Withdrawing…"
                          : "Withdraw"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {total > 0 && (
          <div className="admin-table-bar flex flex-wrap items-center justify-end gap-x-4 gap-y-2 border-t border-t-border px-4 py-3 text-sm text-t-ink">
            <p className="tabular-nums text-t-ink/80">
              {first}–{last} of {formatNumber(total)} announcements
            </p>
            <nav aria-label="Pagination" className="flex items-center gap-1">
              <button
                type="button"
                data-compact
                onClick={() => setPage(page - 1)}
                disabled={page <= 1}
                aria-label="Previous page"
                className={pageButton}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </button>
              {pageNumbers(page - 1, pageCount).map((index, position) =>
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
                    aria-current={index + 1 === page ? "page" : undefined}
                    aria-label={`Page ${index + 1}`}
                    className={cn(
                      pageButton,
                      index + 1 === page &&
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
                onClick={() => setPage(page + 1)}
                disabled={page >= pageCount}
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

      <FormDialog open={composing} onOpenChange={setComposing} title="New announcement">
        <ComposeForm
          onCancel={() => setComposing(false)}
          onSent={(announcement) => {
            setSent(announcement);
            setPage(1);
            setComposing(false);
          }}
        />
      </FormDialog>

      <FormDialog
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewing(null)}
        title={viewing?.title ?? "Announcement"}
      >
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-t-muted">
              <span className="rounded-full bg-t-primary/10 px-2 py-0.5 font-semibold text-t-primary">
                {audienceLabel(viewing.audience)}
              </span>
              <span>
                {formatDashDate(viewing.created_at)}
                {viewing.author && ` · ${viewing.author}`}
              </span>
            </div>
            <p className="whitespace-pre-line text-sm leading-6 text-t-ink">{viewing.body}</p>
            {viewing.link && (
              <p className="text-sm">
                <span className="text-t-muted">Link: </span>
                <span className="font-medium text-t-primary">{viewing.link}</span>
              </p>
            )}
            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-t-bg p-3 text-sm">
              <div>
                <dt className="text-xs text-t-muted">Sent to</dt>
                <dd className="font-semibold tabular-nums">
                  {formatNumber(viewing.recipients)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-t-muted">Read by</dt>
                <dd className="font-semibold tabular-nums">
                  {formatNumber(viewing.read_count)} ({readShare(viewing)})
                </dd>
              </div>
            </dl>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => confirmWithdraw(viewing)}
                disabled={withdraw.isPending}
                className={btnGhostDanger}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
                Withdraw
              </button>
            </div>
          </div>
        )}
      </FormDialog>
    </>
  );
}

const readShare = (item: Announcement) =>
  item.recipients > 0 ? `${Math.round((item.read_count / item.recipients) * 100)}%` : "0%";

function ComposeForm({
  onCancel,
  onSent,
}: {
  onCancel: () => void;
  onSent: (announcement: Announcement) => void;
}) {
  const publish = usePublishAnnouncement();
  const [form, setForm] = useState<AnnouncementInput>(EMPTY);
  const set = <K extends keyof AnnouncementInput>(key: K, value: AnnouncementInput[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const who = audienceLabel(form.audience).toLowerCase();
    if (!window.confirm(`Send this announcement to ${who}? They are notified right away.`)) return;
    publish.mutate(form, { onSuccess: onSent });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {publish.error && <FormAlert message={publish.error.message} />}
      <Field label="Title">
        {(id) => (
          <input
            id={id}
            required
            minLength={3}
            maxLength={140}
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            className={inputClass}
          />
        )}
      </Field>
      <Field label="Message" hint={`${form.body.length}/2000`}>
        {(id, describedBy) => (
          <textarea
            id={id}
            required
            maxLength={2000}
            rows={5}
            value={form.body}
            onChange={(e) => set("body", e.target.value)}
            aria-describedby={describedBy}
            className={cn(inputClass, "h-auto min-h-28 py-2")}
          />
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Send to">
          {(id) => (
            <select
              id={id}
              value={form.audience}
              onChange={(e) => set("audience", e.target.value as AnnouncementAudience)}
              className={inputClass}
            >
              {AUDIENCES.map((audience) => (
                <option key={audience.id} value={audience.id}>
                  {audience.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Link (optional)">
          {(id) => (
            <input
              id={id}
              value={form.link}
              onChange={(e) => set("link", e.target.value)}
              placeholder="/explore/offers"
              pattern="/[^/].*"
              title="A page on this site, starting with /"
              className={inputClass}
            />
          )}
        </Field>
      </div>
      <FormDialogActions
        submitLabel={publish.isPending ? "Sending…" : "Send announcement"}
        onCancel={onCancel}
      />
    </form>
  );
}
