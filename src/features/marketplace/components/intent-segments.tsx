import { ShoppingBag, Store } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import type { OfferSearch } from "@/features/marketplace/types/commodity";

const SEGMENTS: {
  id: NonNullable<OfferSearch["intent"]>;
  label: string;
  hint: string;
  icon?: typeof ShoppingBag;
}[] = [
  { id: "all", label: "All", hint: "Buy & Sell" },
  { id: "buy", label: "Buy requests", hint: "Buyer requests", icon: ShoppingBag },
  { id: "sell", label: "Sell offers", hint: "Seller offers", icon: Store },
];

type IntentSegmentsProps = {
  value: NonNullable<OfferSearch["intent"]>;
  onChange: (intent: NonNullable<OfferSearch["intent"]>) => void;
  resultCount?: number;
  className?: string;
};

export function IntentSegments({ value, onChange, resultCount, className }: IntentSegmentsProps) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <div
        className="flex gap-1.5 overflow-x-auto ank-rail"
        role="tablist"
        aria-label="Buy or Sell filter"
      >
        {SEGMENTS.map((seg) => {
          const active = value === seg.id;
          const Icon = seg.icon;
          return (
            <button
              key={seg.id}
              type="button"
              role="tab"
              aria-selected={active}
              title={seg.hint}
              onClick={() => onChange(seg.id)}
              className={cn(
                "ank-chip inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold tracking-tight sm:px-4",
                active
                  ? seg.id === "all"
                    ? "bg-t-ink text-white shadow-sm"
                    : "bg-t-primary text-white shadow-sm"
                  : "border border-t-border/80 bg-t-surface text-t-ink/80 hover:bg-t-bg hover:text-t-ink",
              )}
            >
              {Icon && <Icon className="h-3.5 w-3.5 opacity-90" aria-hidden />}
              {seg.label}
            </button>
          );
        })}
      </div>
      {resultCount != null && (
        <p className="text-sm font-medium text-t-muted">
          {resultCount} result{resultCount === 1 ? "" : "s"}
        </p>
      )}
    </div>
  );
}
