import { Check, Clock3, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";

import { DashPanel } from "@/features/dashboard/components/dash-shell";
import {
  adminInquiries,
  formatDashDate,
  type AdminInquiryRow,
} from "@/features/dashboard/data/dashboard";
import { fetchAdminInquiries, updateAdminInquiryStatus } from "@/features/admin/api/admin.api";
import { cn } from "@/shared/lib/utils";
import { EmptyHint } from "@/features/marketplace/components/empty-state";
import { AdminPageHeader } from "@/features/admin/components/page/admin-page";

export function AdminInquiriesPage() {
  const [remoteItems, setRemoteItems] = useState<AdminInquiryRow[] | null>(null);
  const items = remoteItems ?? adminInquiries;

  useEffect(() => {
    let active = true;
    void fetchAdminInquiries()
      .then((inquiries) => {
        if (!active) return;
        setRemoteItems(
          inquiries.map((inquiry) => ({
            id: inquiry.id,
            listingReference: inquiry.listing_reference,
            from: inquiry.buyer_id,
            to: inquiry.seller_id,
            subject: "Marketplace inquiry",
            receivedAt: inquiry.received_at,
            status:
              inquiry.status === "Resolved" || inquiry.status === "Closed"
                ? "Resolved"
                : inquiry.status === "Responded"
                  ? "In progress"
                  : "New",
          })),
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const setStatus = (id: string, status: "Resolved" | "New") => {
    if (!remoteItems) {
      return;
    }
    void updateAdminInquiryStatus(id, status)
      .then((updated) =>
        setRemoteItems(
          (current) =>
            current?.map((inquiry) =>
              inquiry.id === id
                ? { ...inquiry, status: updated.status === "Resolved" ? "Resolved" : "New" }
                : inquiry,
            ) ?? null,
        ),
      )
      .catch(() => undefined);
  };

  return (
    <>
      <AdminPageHeader
        title="Inquiries"
        description="Conversations between traders. Message bodies stay private."
      />
      <DashPanel title="Inquiry oversight">
        <p className="mb-5 text-sm text-t-muted">
          Monitor reported or unresolved marketplace conversations. Message contents remain private.
        </p>
        {items.length === 0 && (
          <EmptyHint
            icon={MessageSquare}
            title="No conversations need attention"
            description="Reported or unresolved inquiries between traders will appear here."
          />
        )}
        <div className="grid gap-3">
          {items.map((inquiry) => (
            <article key={inquiry.id} className="rounded-xl border border-t-border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-t-primary/10 text-t-primary">
                    <MessageSquare className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-semibold text-t-ink">{inquiry.subject}</h2>
                    <p className="mt-1 text-sm text-t-muted">
                      {inquiry.from} → {inquiry.to} · {inquiry.listingReference}
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs font-bold",
                    inquiry.status === "Resolved"
                      ? "bg-t-success/15 text-t-success"
                      : inquiry.status === "New"
                        ? "bg-t-primary/10 text-t-primary"
                        : "bg-t-cta/15 text-t-cta",
                  )}
                >
                  {inquiry.status}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-t-border pt-3">
                <span className="flex items-center gap-1.5 text-xs text-t-muted">
                  <Clock3 className="h-3.5 w-3.5" /> {formatDashDate(inquiry.receivedAt)}
                </span>
                {inquiry.status === "Resolved" ? (
                  <button
                    type="button"
                    onClick={() => setStatus(inquiry.id, "New")}
                    className="ank-btn rounded-lg border border-t-border px-3 py-2 text-xs font-semibold"
                  >
                    Reopen
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStatus(inquiry.id, "Resolved")}
                    className="ank-btn inline-flex items-center gap-1 rounded-lg bg-t-primary px-3 py-2 text-xs font-semibold text-white"
                  >
                    <Check className="h-3.5 w-3.5" /> Mark resolved
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </DashPanel>
    </>
  );
}
