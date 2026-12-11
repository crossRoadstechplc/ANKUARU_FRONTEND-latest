import { LockKeyhole } from "lucide-react";

import { openSignIn } from "@/features/auth/stores/sign-in-modal-store";
import { cn } from "@/shared/lib/utils";

/** Stands in for the bank exchange rates until the visitor signs in. */
export function ForexLocked({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-4 rounded-2xl border border-t-border bg-t-surface p-5 shadow-[var(--ank-elev)] sm:flex-row sm:items-center sm:justify-between sm:p-6",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-t-primary/10 text-t-primary">
          <LockKeyhole className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <p className="font-semibold text-t-ink">Exchange rates are for members</p>
          <p className="mt-0.5 text-sm text-t-muted">
            Sign in to see today's USD / ETB buying and selling rates from every bank, and their
            history.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => openSignIn(null)}
        className="inline-flex h-11 shrink-0 items-center rounded-xl bg-t-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-t-primary/90"
      >
        Sign in to view rates
      </button>
    </div>
  );
}
