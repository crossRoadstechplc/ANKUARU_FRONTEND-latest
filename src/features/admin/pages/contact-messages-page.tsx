import { Check, Mail, MailOpen, Phone, RotateCcw, UserRound } from "lucide-react";
import { useState } from "react";

import type { ContactMessage, ContactStatus } from "@/features/admin/api/contact.api";
import { AdminCard, AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { btnGhost, btnPrimary } from "@/features/admin/components/page/buttons";
import {
  useContactMessages,
  useSetContactMessageStatus,
} from "@/features/admin/hooks/use-contact-messages";
import { FormAlert } from "@/features/auth/components/form-alert";
import { topicLabel } from "@/features/contact/data/topics";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import { EmptyHint } from "@/features/marketplace/components/empty-state";
import { cn } from "@/shared/lib/utils";

const TABS: { id: ContactStatus; label: string }[] = [
  { id: "New", label: "New" },
  { id: "Handled", label: "Handled" },
];

/** Messages from the Contact us page; staff reply by email or phone, then mark them handled. */
export function ContactMessagesPage() {
  const [tab, setTab] = useState<ContactStatus>("New");
  const messages = useContactMessages(tab);
  const setStatus = useSetContactMessageStatus();
  const items = messages.data ?? [];

  return (
    <>
      <AdminPageHeader title="Contact messages" />
      {setStatus.error && (
        <div className="mb-4">
          <FormAlert message={setStatus.error.message} />
        </div>
      )}
      {messages.isError && (
        <FormAlert message={`Messages could not be loaded: ${messages.error.message}`} />
      )}
      <div role="tablist" aria-label="Message status" className="mb-4 flex gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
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
          : { description: `${items.length} message${items.length === 1 ? "" : "s"}` })}
        flush
      >
        {messages.isPending ? (
          <TableRowsSkeleton rows={4} label="Loading messages" />
        ) : items.length === 0 ? (
          <div className="p-5">
            <EmptyHint
              icon={tab === "New" ? MailOpen : Mail}
              title={tab === "New" ? "No new messages" : "Nothing handled yet"}
            />
          </div>
        ) : (
          <ul className="divide-y divide-t-border">
            {items.map((message) => (
              <MessageItem
                key={message.id}
                message={message}
                pending={setStatus.isPending && setStatus.variables?.id === message.id}
                onStatus={(status) => setStatus.mutate({ id: message.id, status })}
              />
            ))}
          </ul>
        )}
      </AdminCard>
    </>
  );
}

function MessageItem({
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
    <li className="grid gap-4 p-5 md:grid-cols-[1fr_auto]">
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-t-primary/10 px-2.5 py-0.5 text-xs font-semibold text-t-primary">
            {topicLabel(message.topic)}
          </span>
          <span className="text-xs text-t-muted">
            {formatDashDate(message.created_at)}
            {message.handled_at && ` · handled ${formatDashDate(message.handled_at)}`}
          </span>
        </div>
        <p className="font-semibold text-t-ink">
          {message.name}
          {message.organisation && (
            <span className="font-normal text-t-muted"> · {message.organisation}</span>
          )}
        </p>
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
      </div>
      <div className="flex items-start">
        <button
          type="button"
          disabled={pending}
          onClick={() => onStatus(isNew ? "Handled" : "New")}
          className={cn(isNew ? btnPrimary : btnGhost, "inline-flex items-center gap-1.5")}
        >
          {isNew ? (
            <Check className="h-4 w-4" aria-hidden />
          ) : (
            <RotateCcw className="h-4 w-4" aria-hidden />
          )}
          {isNew ? "Mark handled" : "Mark as new"}
        </button>
      </div>
    </li>
  );
}
