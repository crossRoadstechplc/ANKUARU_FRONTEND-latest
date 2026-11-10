import { formatQty } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import type { RfqOpportunity } from "@/features/marketplace/types/marketplace";

type RfqCardProps = {
  rfq: RfqOpportunity;
  onView: (rfq: RfqOpportunity) => void;
};

export function RfqCard({ rfq, onView }: RfqCardProps) {
  return (
    <article className="ank-card flex flex-col rounded-2xl bg-t-surface p-5 ring-1 ring-t-border">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-t-ink/40">
            Demonstration RFQ
          </p>
          <h3 className="mt-1 font-display text-lg font-bold text-t-primary">{rfq.reference}</h3>
        </div>
        <StatusBadge status={rfq.status} />
      </div>

      <dl className="mt-4 grid gap-2 text-sm">
        <div className="flex justify-between gap-2">
          <dt className="text-t-ink/50">Coffee</dt>
          <dd className="text-right font-semibold">{rfq.coffeeType}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-t-ink/50">Grade</dt>
          <dd className="text-right font-semibold">{rfq.grade}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-t-ink/50">Quantity</dt>
          <dd className="text-right font-semibold">{formatQty(rfq.quantityKg)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-t-ink/50">Delivery</dt>
          <dd className="text-right font-semibold">{rfq.deliveryLocation}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-t-ink/50">Deadline</dt>
          <dd className="text-right font-semibold">{rfq.quotationDeadline}</dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={() => onView(rfq)}
        className="ank-btn mt-5 w-full rounded-xl border-2 border-t-primary px-4 py-2.5 text-sm font-bold text-t-primary"
      >
        View RFQ
      </button>
    </article>
  );
}

function StatusBadge({ status }: { status: RfqOpportunity["status"] }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold",
        status === "Open" && "bg-t-success/15 text-t-success",
        status === "Closing Soon" && "bg-t-cta/15 text-t-cta",
        status === "Closed" && "bg-t-border text-t-ink/60",
      )}
    >
      {status}
    </span>
  );
}
