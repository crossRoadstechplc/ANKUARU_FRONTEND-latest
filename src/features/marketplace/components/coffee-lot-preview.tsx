import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { formatIndicativePrice, formatQty } from "@/shared/lib/format";
import type { CoffeeLot, Supplier } from "@/features/marketplace/types/marketplace";

type CoffeeLotPreviewProps = {
  lot: CoffeeLot | null;
  supplier?: Supplier | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRequestQuote: (lot: CoffeeLot) => void;
};

export function CoffeeLotPreview({
  lot,
  supplier,
  open,
  onOpenChange,
  onRequestQuote,
}: CoffeeLotPreviewProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital max-h-[90dvh] gap-3 overflow-y-auto border-t-border bg-t-surface p-4 text-t-ink sm:max-w-lg">
        {lot && (
          <>
            <DialogHeader>
              <DialogTitle className="font-display text-xl text-t-primary">{lot.name}</DialogTitle>
              <DialogDescription className="text-t-ink/65">
                {lot.cuppingNotes ?? "Demonstration coffee lot details."}
              </DialogDescription>
            </DialogHeader>
            <img
              src={lot.imageUrl}
              alt={`${lot.name} from ${lot.origin}`}
              loading="lazy"
              decoding="async"
              className="aspect-[16/10] w-full rounded-xl object-cover"
            />
            <p className="text-xs font-semibold uppercase tracking-wide text-t-ink/40">
              {lot.demoLabel ?? "Demonstration listing"}
            </p>
            <dl className="grid gap-2 text-sm">
              <Row label="Origin" value={lot.origin} />
              <Row label="Grade" value={lot.grade} />
              <Row label="Processing" value={lot.processingMethod} />
              <Row label="Available" value={formatQty(lot.availableQuantityKg)} />
              <Row label="Supplier" value={supplier?.name ?? "—"} />
              <Row
                label="Indicative price"
                value={formatIndicativePrice(lot.indicativePriceUsdPerKg)}
              />
              {lot.altitudeMasl != null && (
                <Row label="Altitude" value={`${lot.altitudeMasl.toLocaleString()} masl`} />
              )}
              {lot.harvestYear != null && <Row label="Harvest" value={String(lot.harvestYear)} />}
            </dl>
            <p className="text-xs text-t-ink/50">
              Indicative price shown for demonstration. No payment is processed here.
            </p>
            <button
              type="button"
              className="ank-btn w-full rounded-xl bg-t-cta py-2.5 text-sm font-bold text-t-surface"
              onClick={() => onRequestQuote(lot)}
            >
              Request Quote
            </button>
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
