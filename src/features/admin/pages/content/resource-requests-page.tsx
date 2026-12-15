import { BadgeCheck, Ban, Check, KeyRound, Mail, MailWarning, Send, X } from "lucide-react";
import { useState } from "react";

import type {
  AccessEmailOutcome,
  AccessStatus,
  StaffAccessRequest,
} from "@/features/admin/api/content.api";
import { AdminCard, AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { btnGhost, btnGhostDanger, btnPrimary } from "@/features/admin/components/page/buttons";
import {
  useDecideResourceRequest,
  useResendResourceEmail,
  useResourceRequests,
  useRevokeResourceAccess,
} from "@/features/admin/hooks/use-resource-requests";
import { FormAlert } from "@/features/auth/components/form-alert";
import { TableRowsSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import { EmptyHint } from "@/features/marketplace/components/empty-state";
import { cn } from "@/shared/lib/utils";

const TABS: { id: AccessStatus; label: string }[] = [
  { id: "Pending", label: "Waiting" },
  { id: "Approved", label: "Approved" },
  { id: "Rejected", label: "Declined" },
  { id: "Revoked", label: "Revoked" },
];

/** What happened to the approval email, for the admin's notice. */
function emailNotice(outcome: AccessEmailOutcome, email: string | null) {
  if (outcome.emailed) return ` The resource was emailed to ${email ?? "the trader"}.`;
  return ` The email was not sent: ${outcome.email_error ?? "unknown error"} You can resend it from the Approved tab.`;
}

/**
 * Traders asking for restricted resources; admins approve or decline each one.
 * An approved resource is emailed to the trader; admins can resend that email
 * or revoke the access later.
 */
export function ResourceRequestsPage() {
  const [tab, setTab] = useState<AccessStatus>("Pending");
  const requests = useResourceRequests(tab);
  const decide = useDecideResourceRequest();
  const resend = useResendResourceEmail();
  const revoke = useRevokeResourceAccess();
  const [notice, setNotice] = useState("");
  const items = requests.data ?? [];
  const failure = decide.error ?? resend.error ?? revoke.error;

  return (
    <>
      <AdminPageHeader title="Resource access requests" />
      <p
        role="status"
        aria-live="polite"
        className="mb-4 text-sm font-semibold text-t-success empty:hidden"
      >
        {notice}
      </p>
      {failure && (
        <div className="mb-4">
          <FormAlert message={failure.message} />
        </div>
      )}
      {requests.isError && (
        <FormAlert message={`Requests could not be loaded: ${requests.error.message}`} />
      )}
      <div role="tablist" aria-label="Request status" className="mb-4 flex gap-2">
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
        title={TABS.find((item) => item.id === tab)!.label}
        {...(requests.isPending
          ? {}
          : { description: `${items.length} request${items.length === 1 ? "" : "s"}` })}
        flush
      >
        {requests.isPending ? (
          <TableRowsSkeleton rows={4} label="Loading access requests" />
        ) : items.length === 0 ? (
          <div className="p-5">
            <EmptyHint
              icon={KeyRound}
              title={tab === "Pending" ? "Nothing waiting" : "No requests here"}
            />
          </div>
        ) : (
          <ul className="divide-y divide-t-border">
            {items.map((request) => (
              <RequestItem
                key={request.id}
                request={request}
                pending={
                  (decide.isPending && decide.variables?.id === request.id) ||
                  (resend.isPending && resend.variables?.id === request.id) ||
                  (revoke.isPending && revoke.variables?.id === request.id)
                }
                onDecide={(decision, note) =>
                  decide.mutate(
                    { id: request.id, decision, note },
                    {
                      onSuccess: (outcome) =>
                        setNotice(
                          `${request.requester_name ?? "The trader"} was ${
                            decision === "approve" ? "given access to" : "declined for"
                          } ${request.resource_title}.${
                            decision === "approve"
                              ? emailNotice(outcome, request.delivery_email)
                              : ""
                          }`,
                        ),
                    },
                  )
                }
                onResend={(email) =>
                  resend.mutate(
                    { id: request.id, email },
                    {
                      onSuccess: (outcome) =>
                        setNotice(
                          outcome.emailed
                            ? `${request.resource_title} was emailed to ${email ?? request.delivery_email ?? "the trader"}.`
                            : `The email was not sent: ${outcome.email_error ?? "unknown error"}`,
                        ),
                    },
                  )
                }
                onRevoke={(note) =>
                  revoke.mutate(
                    { id: request.id, note },
                    {
                      onSuccess: () =>
                        setNotice(
                          `${request.requester_name ?? "The trader"} no longer has access to ${request.resource_title}.`,
                        ),
                    },
                  )
                }
              />
            ))}
          </ul>
        )}
      </AdminCard>
    </>
  );
}

function RequestItem({
  request,
  pending,
  onDecide,
  onResend,
  onRevoke,
}: {
  request: StaffAccessRequest;
  pending: boolean;
  onDecide: (decision: "approve" | "reject", note: string | null) => void;
  onResend: (email: string | null) => void;
  onRevoke: (note: string | null) => void;
}) {
  const [note, setNote] = useState("");
  // "email": correcting the address before resending; "revoke": confirming a revoke.
  const [editing, setEditing] = useState<"email" | "revoke" | null>(null);
  const [email, setEmail] = useState(request.delivery_email ?? "");
  const open = request.status === "Pending";
  const approved = request.status === "Approved";
  const inputClass =
    "h-9 rounded-md border border-t-border bg-t-surface px-2.5 text-sm outline-none focus:border-t-primary";
  return (
    <li className="grid gap-4 p-5 md:grid-cols-[1fr_auto]">
      <div className="min-w-0 space-y-1.5">
        <p className="font-semibold text-t-ink">{request.resource_title}</p>
        {request.resource_provider && (
          <p className="text-xs text-t-muted">Provided by {request.resource_provider}</p>
        )}
        <p className="flex items-center gap-1.5 text-sm text-t-ink">
          {request.requester_name ?? "Unknown trader"}
          {request.requester_verified && (
            <BadgeCheck className="h-4 w-4 text-t-primary" aria-label="Verified trader" />
          )}
          <span className="text-t-muted">· asked {formatDashDate(request.created_at)}</span>
        </p>
        <DeliveryLine request={request} />
        <blockquote className="rounded-lg bg-t-bg px-3 py-2 text-sm text-t-ink">
          {request.reason}
        </blockquote>
        {!open && request.decision_note && (
          <p className="text-xs text-t-muted">Note to trader: {request.decision_note}</p>
        )}
      </div>
      {open ? (
        <div className="flex w-full flex-col gap-2 md:w-64">
          <label className="sr-only" htmlFor={`note-${request.id}`}>
            Note to the trader
          </label>
          <input
            id={`note-${request.id}`}
            value={note}
            maxLength={500}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Optional note to the trader"
            className={inputClass}
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => onDecide("approve", note.trim() || null)}
              className={cn(btnPrimary, "flex-1")}
            >
              <Check className="h-4 w-4" aria-hidden /> Approve
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => onDecide("reject", note.trim() || null)}
              className={cn(btnGhost, "flex-1 border border-t-border")}
            >
              <X className="h-4 w-4" aria-hidden /> Decline
            </button>
          </div>
          {request.delivery_email && (
            <p className="text-xs text-t-muted">Approving emails the resource to the trader.</p>
          )}
        </div>
      ) : approved ? (
        <div className="flex w-full flex-col gap-2 md:w-64">
          <p className="text-sm text-t-muted">
            Approved{request.decided_at ? ` ${formatDashDate(request.decided_at)}` : ""}
          </p>
          {editing === "email" ? (
            <form
              className="flex flex-col gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const value = email.trim();
                onResend(value && value !== request.delivery_email ? value : null);
                setEditing(null);
              }}
            >
              <label className="sr-only" htmlFor={`email-${request.id}`}>
                Email address
              </label>
              <input
                id={`email-${request.id}`}
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={inputClass}
              />
              <div className="flex gap-2">
                <button type="submit" disabled={pending} className={cn(btnPrimary, "flex-1")}>
                  <Send className="h-4 w-4" aria-hidden /> Send
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className={cn(btnGhost, "flex-1 border border-t-border")}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : editing === "revoke" ? (
            <div className="flex flex-col gap-2">
              <label className="sr-only" htmlFor={`revoke-${request.id}`}>
                Reason for the trader
              </label>
              <input
                id={`revoke-${request.id}`}
                value={note}
                maxLength={500}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Optional reason for the trader"
                className={inputClass}
              />
              <p className="text-xs text-t-muted">
                The resource locks again for this trader. Emails already sent cannot be recalled.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    onRevoke(note.trim() || null);
                    setEditing(null);
                  }}
                  className={cn(btnGhostDanger, "flex-1 border border-red-300 text-red-700")}
                >
                  <Ban className="h-4 w-4" aria-hidden /> Revoke
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className={cn(btnGhost, "flex-1 border border-t-border")}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setEmail(request.delivery_email ?? "");
                  setEditing("email");
                }}
                className={cn(btnGhost, "flex-1 border border-t-border")}
              >
                <Mail className="h-4 w-4" aria-hidden />{" "}
                {request.emailed_at ? "Resend" : "Send email"}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setNote("");
                  setEditing("revoke");
                }}
                className={cn(btnGhostDanger, "flex-1 border border-t-border")}
              >
                <Ban className="h-4 w-4" aria-hidden /> Revoke
              </button>
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-t-muted">
          {request.status === "Revoked" ? "Revoked" : "Declined"}
          {request.decided_at ? ` ${formatDashDate(request.decided_at)}` : ""}
        </p>
      )}
    </li>
  );
}

/** Where the resource goes, and for an approved request whether it was emailed. */
function DeliveryLine({ request }: { request: StaffAccessRequest }) {
  if (!request.delivery_email) {
    return <p className="text-xs text-t-muted">No email address given</p>;
  }
  const failed = request.status === "Approved" && !request.emailed_at;
  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-1.5 text-xs",
        failed ? "text-red-700" : "text-t-muted",
      )}
    >
      {failed ? (
        <MailWarning className="h-3.5 w-3.5" aria-hidden />
      ) : (
        <Mail className="h-3.5 w-3.5" aria-hidden />
      )}
      {request.delivery_email}
      {request.status === "Approved" &&
        (request.emailed_at
          ? ` · emailed ${formatDashDate(request.emailed_at)}`
          : ` · not emailed${request.email_error ? `: ${request.email_error}` : ""}`)}
    </p>
  );
}
