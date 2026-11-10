import { Check, X } from "lucide-react";
import { useId, useState } from "react";

import { btnGhostDanger, btnPrimary } from "@/features/admin/components/page/buttons";
import type { ReviewDecision } from "@/features/admin/hooks/use-listing-review";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

const REASONS = [
  "Missing details: add grade, quantity and price.",
  "Photo does not show the product on offer.",
  "Duplicate of another listing.",
  "Not an agricultural commodity we trade.",
];

/**
 * Approve and Reject for one listing. Rejecting asks for a reason, which the
 * trader sees on their listing.
 */
export function ReviewActions({
  id,
  name,
  disabled = false,
  canApprove = true,
  onDecide,
}: {
  id: string;
  /** The listing, for button labels and the dialog title. */
  name: string;
  disabled?: boolean;
  /** False when the owner is not verified, so it cannot go live yet. */
  canApprove?: boolean;
  onDecide: (decision: ReviewDecision) => void;
}) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const reasonId = useId();
  const tooShort = reason.trim().length < 3;

  return (
    <div className="flex justify-end gap-1">
      <button
        type="button"
        disabled={disabled || !canApprove}
        title={canApprove ? undefined : "The trader must be verified first"}
        onClick={() => onDecide({ id, decision: "approve" })}
        aria-label={`Approve ${name}`}
        className={btnPrimary}
      >
        <Check className="h-3.5 w-3.5" aria-hidden /> Approve
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setRejecting(true)}
        aria-label={`Reject ${name}`}
        className={btnGhostDanger}
      >
        <X className="h-3.5 w-3.5" aria-hidden /> Reject
      </button>
      <Dialog
        open={rejecting}
        onOpenChange={(open) => {
          setRejecting(open);
          if (!open) setReason("");
        }}
      >
        <DialogContent className="theme-digital admin-console max-w-md rounded-2xl border-t-border bg-t-surface text-t-ink">
          <DialogHeader>
            <DialogTitle>Reject {name}?</DialogTitle>
            <DialogDescription className="text-t-muted">
              The trader sees your reason and can resubmit the listing.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (tooShort) return;
              onDecide({ id, decision: "reject", reason: reason.trim() });
              setRejecting(false);
              setReason("");
            }}
          >
            <div role="group" aria-label="Common reasons" className="flex flex-wrap gap-1.5">
              {REASONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setReason(option)}
                  className="rounded-full border border-t-border px-2.5 py-1 text-xs text-t-muted hover:border-t-primary hover:text-t-primary"
                >
                  {option}
                </button>
              ))}
            </div>
            <label htmlFor={reasonId} className="block text-sm font-semibold">
              Reason for the trader
            </label>
            <textarea
              id={reasonId}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={500}
              rows={3}
              className="w-full rounded-xl border border-t-border bg-t-surface p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-t-primary"
            />
            <button
              type="submit"
              disabled={tooShort}
              className="ank-btn h-11 w-full rounded-xl bg-red-700 text-sm font-bold text-white disabled:opacity-50"
            >
              Reject listing
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
