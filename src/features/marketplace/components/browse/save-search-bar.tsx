import { Bookmark, BookmarkCheck } from "lucide-react";

import { useSavedSearches } from "@/features/marketplace/hooks/use-saved-searches";
import type { OfferSearch } from "@/features/marketplace/types/commodity";

/** Saves the current filters, or removes them when already saved. */
export function SaveSearchBar({ filters, label }: { filters: OfferSearch; label: string }) {
  const { findSaved, saveSearch, removeSearch } = useSavedSearches();
  const saved = findSaved(filters);

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-t-primary/30 bg-t-primary/5 px-3 py-2">
      <p className="text-xs text-t-muted">
        {saved
          ? "Saved. Find it again under Saved in your dashboard."
          : "Save this search to come back to it quickly."}
      </p>
      <button
        type="button"
        aria-pressed={!!saved}
        onClick={() =>
          saved ? removeSearch(saved.id) : saveSearch(filters, label || "All listings")
        }
        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-t-surface px-3 text-xs font-semibold text-t-primary shadow-sm"
      >
        {saved ? (
          <BookmarkCheck className="h-4 w-4" aria-hidden />
        ) : (
          <Bookmark className="h-4 w-4" aria-hidden />
        )}
        {saved ? "Search saved" : "Save search"}
      </button>
    </div>
  );
}
