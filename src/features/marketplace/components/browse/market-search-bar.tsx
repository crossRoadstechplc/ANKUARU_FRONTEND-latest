import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** Pause after the last keystroke before the results update. */
const DEBOUNCE_MS = 250;

/**
 * Searches the listings as you type. `query` is the search in the URL; the box
 * follows it when it changes elsewhere (header search, a removed chip, Clear all).
 */
export function MarketSearchBar({
  query,
  onSearch,
}: {
  query: string;
  onSearch: (q: string) => void;
}) {
  const [text, setText] = useState(query);
  const committed = useRef(query);
  const timer = useRef<number | undefined>(undefined);
  // The latest callback, so a pending search never applies stale filters.
  const search = useRef(onSearch);
  search.current = onSearch;

  useEffect(() => {
    if (query !== committed.current) {
      committed.current = query;
      setText(query);
    }
  }, [query]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const commit = (value: string) => {
    window.clearTimeout(timer.current);
    const next = value.trim();
    if (next === committed.current) return;
    committed.current = next;
    search.current(next);
  };

  const change = (value: string) => {
    setText(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => commit(value), DEBOUNCE_MS);
  };

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        commit(text);
      }}
      className="flex h-12 items-center gap-2 rounded-2xl border border-t-border bg-t-surface pl-4 pr-1.5 shadow-[var(--ank-elev)] transition-shadow focus-within:border-t-primary focus-within:ring-4 focus-within:ring-t-primary/10"
    >
      <Search className="h-5 w-5 shrink-0 text-t-muted" aria-hidden />
      <input
        type="search"
        aria-label="Search listings"
        placeholder="Search commodities, suppliers, or regions"
        value={text}
        onChange={(event) => change(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && text) {
            event.preventDefault();
            change("");
            commit("");
          }
        }}
        className="min-w-0 flex-1 bg-transparent text-base text-t-ink outline-none placeholder:text-t-muted [&::-webkit-search-cancel-button]:hidden"
      />
      {text && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setText("");
            commit("");
          }}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-t-muted transition-colors hover:bg-t-soft hover:text-t-ink"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      )}
      <button
        type="submit"
        className="hidden h-9 shrink-0 rounded-xl bg-t-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-t-primary/90 sm:block"
      >
        Search
      </button>
    </form>
  );
}
