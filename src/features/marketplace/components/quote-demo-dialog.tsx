import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import type { CoffeeLot } from "@/features/marketplace/types/marketplace";

type QuoteDemoDialogProps = {
  lot: CoffeeLot | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function QuoteDemoDialog({ lot, open, onOpenChange }: QuoteDemoDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="theme-digital border-t-border bg-t-surface p-5 text-t-ink sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl text-t-primary">Request a quote</DialogTitle>
          <DialogDescription className="text-t-ink/65">
            Demonstration opportunity preview
          </DialogDescription>
        </DialogHeader>
        {lot && (
          <div className="mt-2 space-y-3">
            <p className="text-sm font-semibold text-t-ink">{lot.name}</p>
            <p className="rounded-xl bg-t-bg p-4 text-sm leading-relaxed text-t-ink/75 ring-1 ring-t-border">
              Join the marketplace or sign in to respond to this demonstration opportunity. No
              quotation has been sent.
            </p>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="ank-btn w-full rounded-xl bg-t-primary py-2.5 text-sm font-bold text-t-surface"
            >
              Close
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
