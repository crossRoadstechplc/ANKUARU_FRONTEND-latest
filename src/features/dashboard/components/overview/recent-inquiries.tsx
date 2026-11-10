import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, MessageSquare } from "lucide-react";

import { Avatar, StatusTag } from "@/features/dashboard/components/ui/workspace";
import { formatDashDate } from "@/features/dashboard/data/dashboard";
import { counterpartName, inquiryProduct } from "@/features/dashboard/hooks/use-trader-desk";
import type { InquiryWithContext } from "@/features/marketplace/api/marketplace.api";
import { EmptyHint, emptyHintActionClass } from "@/features/marketplace/components/empty-state";

/** The latest inquiries either way, newest first, as a compact table. */
export function RecentInquiries({
  inquiries,
  userId,
  limit = 5,
}: {
  inquiries: InquiryWithContext[];
  userId: string | undefined;
  limit?: number;
}) {
  const navigate = useNavigate();
  if (inquiries.length === 0) {
    return (
      <div className="p-5">
        <EmptyHint
          icon={MessageSquare}
          title="No inquiries yet"
          description="Questions about your listings, and the ones you send, show up here."
          action={
            <Link to="/explore/offers" className={emptyHintActionClass}>
              Browse the market
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="ws-table responsive-table w-full min-w-[560px] text-left text-sm">
        <thead>
          <tr className="text-xs text-t-muted">
            <th className="px-5 py-3 font-medium">From / to</th>
            <th className="px-3 py-3 font-medium">Listing</th>
            <th className="px-3 py-3 font-medium">Status</th>
            <th className="px-5 py-3 text-right font-medium">Date</th>
          </tr>
        </thead>
        <tbody>
          {inquiries.slice(0, limit).map((inquiry) => {
            const incoming = inquiry.seller_id === userId;
            const Direction = incoming ? ArrowDownLeft : ArrowUpRight;
            const name = counterpartName(inquiry, userId);
            const open = () =>
              void navigate({
                to: "/dashboard/inquiries/$inquiryId",
                params: { inquiryId: inquiry.id },
              });
            return (
              <tr key={inquiry.id} className="cursor-pointer" onClick={open}>
                <td data-label="From / to" className="px-5 py-3 sm:py-2.5">
                  <Link
                    to="/dashboard/inquiries/$inquiryId"
                    params={{ inquiryId: inquiry.id }}
                    onClick={(event) => event.stopPropagation()}
                    className="flex items-center gap-2.5"
                  >
                    <Avatar name={name} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-t-ink">
                        {incoming ? `From ${name}` : `To ${name}`}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-t-muted">
                        <Direction className="h-3 w-3" aria-hidden />
                        {incoming ? "Received" : "Sent"}
                      </span>
                    </span>
                  </Link>
                </td>
                <td data-label="Listing" className="px-3 py-3 sm:py-2.5">
                  <span className="block truncate text-t-ink">
                    {inquiryProduct(inquiry) ?? "Listing"}
                  </span>
                  <span className="block truncate text-xs text-t-muted">
                    {inquiry.listing_reference}
                  </span>
                </td>
                <td data-label="Status" className="px-3 py-3 sm:py-2.5">
                  <StatusTag status={inquiry.status} />
                </td>
                <td
                  data-label="Date"
                  className="whitespace-nowrap px-5 py-3 text-right text-xs text-t-muted sm:py-2.5"
                >
                  {formatDashDate(inquiry.created_at)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
