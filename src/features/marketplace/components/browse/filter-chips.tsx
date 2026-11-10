import { X } from "lucide-react";

import type { OfferSearch } from "@/features/marketplace/types/commodity";

/** The active filters, each removable, plus "Clear all". */
export function FilterChips({
  chips,
  onRemove,
  onClear,
}: {
  chips: { key: keyof OfferSearch; label: string }[];
  onRemove: (key: keyof OfferSearch) => void;
  onClear: () => void;
}) {
  if (chips.length === 0) return null;
  return (
    <>
      {chips.map((chip) => (
        <button
          key={`${chip.key}-${chip.label}`}
          type="button"
          onClick={() => onRemove(chip.key)}
          aria-label={`Remove ${chip.label} filter`}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-t-primary/20 bg-t-primary/5 px-3 text-xs font-medium text-t-primary"
        >
          {chip.label}
          <X className="h-3 w-3" aria-hidden />
        </button>
      ))}
      <button
        type="button"
        onClick={onClear}
        className="min-h-8 px-2 text-xs text-t-muted underline"
      >
        Clear all
      </button>
    </>
  );
}
