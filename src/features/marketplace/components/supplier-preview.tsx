import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import type { Supplier } from "@/features/marketplace/types/marketplace";

type SupplierPreviewProps = {
  supplier: Supplier | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function SupplierPreview({ supplier, open, onOpenChange }: SupplierPreviewProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital max-h-[90dvh] gap-3 overflow-y-auto border-t-border bg-t-surface p-4 text-t-ink sm:max-w-lg">
        {supplier && (
          <>
            <DialogHeader>
              <DialogTitle className="font-display text-xl text-t-primary">
                {supplier.name}
              </DialogTitle>
              <DialogDescription className="text-t-ink/65">
                Organization profile preview — demonstration data only.
              </DialogDescription>
            </DialogHeader>
            <dl className="mt-2 grid gap-2 text-sm">
              <Row label="Location" value={supplier.location} />
              <Row label="Specialization" value={supplier.specialization} />
              <Row label="Available lots" value={String(supplier.availableLots)} />
              <Row label="Verification" value={supplier.verificationStatus} />
              {supplier.founded && <Row label="Founded" value={supplier.founded} />}
            </dl>
            <p className="mt-3 rounded-xl bg-t-bg p-3 text-sm leading-relaxed text-t-ink/70 ring-1 ring-t-border">
              {supplier.profilePreview}
            </p>
            <p className="text-xs text-t-ink/50">
              Contact details are not exposed on this demonstration page. Join the marketplace to
              connect through platform workflows.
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
