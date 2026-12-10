import { BadgeCheck, Check, KeyRound, X } from "lucide-react";
import { useState } from "react";

import type { AccessStatus, StaffAccessRequest } from "@/features/admin/api/content.api";
import { AdminCard, AdminPageHeader } from "@/features/admin/components/page/admin-page";
import { btnGhost, btnPrimary } from "@/features/admin/components/page/buttons";
import {
  useDecideResourceRequest,
  useResourceRequests,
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
];

/** Traders asking for restricted resources; admins approve or decline each one. */
export function ResourceRequestsPage() {
  const [tab, setTab] = useState<AccessStatus>("Pending");
  const requests = useResourceRequests(tab);
  const decide = useDecideResourceRequest();
  const [notice, setNotice] = useState("");
  const items = requests.data ?? [];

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
      {decide.error && (
        <div className="mb-4">
          <FormAlert message={decide.error.message} />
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
                pending={decide.isPending && decide.variables?.id === request.id}
                onDecide={(decision, note) =>
                  decide.mutate(
                    { id: request.id, decision, note },
                    {
                      onSuccess: () =>
                        setNotice(
                          `${request.requester_name ?? "The trader"} was ${
                            decision === "approve" ? "given access to" : "declined for"
                          } ${request.resource_title}.`,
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
}: {
  request: StaffAccessRequest;
  pending: boolean;
  onDecide: (decision: "approve" | "reject", note: string | null) => void;
}) {
  const [note, setNote] = useState("");
  const open = request.status === "Pending";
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
            className="h-9 rounded-md border border-t-border bg-t-surface px-2.5 text-sm outline-none focus:border-t-primary"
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
        </div>
      ) : (
        <p className="text-sm text-t-muted">
          {request.status === "Approved" ? "Approved" : "Declined"}
          {request.decided_at ? ` ${formatDashDate(request.decided_at)}` : ""}
        </p>
      )}
    </li>
  );
}
