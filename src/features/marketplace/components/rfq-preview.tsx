import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { formatQty } from "@/shared/lib/format";
import type { RfqOpportunity } from "@/features/marketplace/types/marketplace";

type RfqPreviewProps = {
  rfq: RfqOpportunity | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function RfqPreview({ rfq, open, onOpenChange }: RfqPreviewProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital max-h-[90dvh] gap-3 overflow-y-auto border-t-border bg-t-surface p-4 text-t-ink sm:max-w-lg">
        {rfq && (
          <>
            <DialogHeader>
              <DialogTitle className="font-display text-xl text-t-primary">
                {rfq.reference}
              </DialogTitle>
              <DialogDescription className="text-t-ink/65">
                Demonstration RFQ — read-only preview. No submission or response is available.
              </DialogDescription>
            </DialogHeader>
            <dl className="mt-2 grid gap-2 text-sm">
              <Row label="Coffee type" value={rfq.coffeeType} />
              <Row label="Grade" value={rfq.grade} />
              <Row label="Quantity" value={formatQty(rfq.quantityKg)} />
              <Row label="Delivery" value={rfq.deliveryLocation} />
              <Row label="Quotation deadline" value={rfq.quotationDeadline} />
              <Row label="Status" value={rfq.status} />
            </dl>
            <p className="mt-3 rounded-xl bg-t-bg p-3 text-sm leading-relaxed text-t-ink/70 ring-1 ring-t-border">
              {rfq.notes}
            </p>
            <p className="text-xs font-semibold text-t-ink/45">
              Join the marketplace or sign in to respond to this demonstration opportunity.
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b border-t-border pb-2">
      <dt className="text-t-ink/50">{label}</dt>
      <dd className="text-right font-semibold">{value}</dd>
    </div>
  );
}
