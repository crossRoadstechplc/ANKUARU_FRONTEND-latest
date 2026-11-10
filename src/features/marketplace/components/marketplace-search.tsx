import { Link, useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";

import { CATEGORIES, COFFEE_REGIONS } from "@/features/marketplace/data/commodity-taxonomy";
import { bilingual } from "@/features/marketplace/data/commodity-taxonomy";
import { usePreferencesStore } from "@/features/marketplace/stores/preferences-store";
import { useHydrated } from "@/shared/lib/persisted-store";
import { cn } from "@/shared/lib/utils";
import type { OfferSearch } from "@/features/marketplace/types/commodity";

const POPULAR = ["Coffee", "Sesame", "Pulses", "Sidama", "Yirgacheffe", "Grade 1"];

type MarketplaceSearchProps = {
  initialQuery?: string;
  size?: "hero" | "header";
  /** Rounded search layout for homepage discovery. */
  variant?: "default" | "discovery";
  placeholder?: string;
  className?: string;
  onSearch?: (q: string) => void;
  filters?: OfferSearch;
  filterControl?: ReactNode;
};

export function MarketplaceSearch({
  initialQuery = "",
  size = "hero",
  variant = "default",
  placeholder = "Search coffee, sesame, pulses…",
  className,
  onSearch,
  filters = {},
  filterControl,
}: MarketplaceSearchProps) {
  const [value, setValue] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const listboxId = useId();

  useHydrated(usePreferencesStore);
  const recent = usePreferencesStore((state) => state.recentSearches);
  const pushRecent = usePreferencesStore((state) => state.addRecentSearch);

  useEffect(() => {
    setValue(initialQuery);
    setActiveSuggestion(-1);
  }, [initialQuery]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const suggestions = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return [];
    const cats = CATEGORIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.nameAm?.includes(value.trim()),
    ).map((c) => ({ type: "Category", label: bilingual(c.name, c.nameAm), value: c.name }));
    const regions = COFFEE_REGIONS.filter((r) => r.name.toLowerCase().includes(q)).map((r) => ({
      type: "Region",
      label: r.name,
      value: r.name,
    }));
    return [...cats, ...regions].slice(0, 6);
  }, [value]);

  useEffect(() => {
    setActiveSuggestion(-1);
  }, [value]);

  const go = (q: string) => {
    const query = q.trim();
    if (query) pushRecent(query);
    setOpen(false);
    if (onSearch) {
      onSearch(query);
      return;
    }
    void navigate({
      to: "/explore/offers",
      search: { ...filters, q: query },
    });
  };

  const selectSuggestion = (index: number) => {
    const suggestion = suggestions[index];
    if (!suggestion) return;
    setValue(suggestion.value);
    go(suggestion.value);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    go(value);
  };

  const isHero = size === "hero";
  const isDiscovery = variant === "discovery";

  return (
    <div
      ref={wrapRef}
      className={cn("relative w-full", open && "z-40", className)}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <form
        onSubmit={submit}
        role="search"
        className={cn(
          "ank-search-shell flex items-center gap-2 border border-t-border/70 bg-t-surface shadow-sm",
          isDiscovery
            ? "rounded-full px-3 py-1.5 sm:px-4"
            : isHero
              ? "rounded-[1.1rem] p-1.5"
              : "rounded-xl px-2 py-1.5",
        )}
      >
        <Search
          className={cn(
            "shrink-0 text-t-muted",
            isHero || isDiscovery ? "ml-1 h-5 w-5" : "h-4 w-4",
          )}
          aria-hidden
        />
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && suggestions.length > 0) {
              event.preventDefault();
              setOpen(true);
              setActiveSuggestion((index) => (index + 1) % suggestions.length);
            }
            if (event.key === "ArrowUp" && suggestions.length > 0) {
              event.preventDefault();
              setActiveSuggestion((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
            }
            if (event.key === "Enter" && activeSuggestion >= 0) {
              event.preventDefault();
              selectSuggestion(activeSuggestion);
            }
            if (event.key === "Escape") {
              setOpen(false);
              setActiveSuggestion(-1);
            }
          }}
          placeholder={placeholder}
          className={cn(
            "min-w-0 flex-1 bg-transparent font-medium text-t-ink outline-none placeholder:text-t-muted",
            isHero || isDiscovery ? "py-3 text-base" : "py-1.5 text-sm",
          )}
          aria-label="Search marketplace"
          aria-autocomplete="list"
          aria-controls={listboxId}
          aria-expanded={open}
          aria-activedescendant={
            activeSuggestion >= 0 ? `${listboxId}-option-${activeSuggestion}` : undefined
          }
          autoComplete="off"
        />
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            className="rounded-lg p-1.5 text-t-muted hover:bg-t-bg"
            onClick={() => {
              setValue("");
              setOpen(true);
            }}
          >
            <X className="h-4 w-4" />
          </button>
        )}
        {filterControl}
        <button
          type="submit"
          className={cn(
            "ank-btn shrink-0 rounded-xl bg-t-primary font-semibold text-white",
            isHero ? "h-12 px-5 text-sm" : "h-9 px-3 text-xs",
            isDiscovery && "rounded-full",
          )}
        >
          Search
        </button>
      </form>

      {open && (
        <div
          id={listboxId}
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 overflow-hidden rounded-2xl border border-t-border bg-t-surface shadow-lg"
        >
          {suggestions.length > 0 ? (
            <ul className="py-2" role="listbox" aria-label="Search suggestions">
              {suggestions.map((s) => (
                <li key={`${s.type}-${s.value}`}>
                  <button
                    type="button"
                    id={`${listboxId}-option-${suggestions.indexOf(s)}`}
                    role="option"
                    aria-selected={activeSuggestion === suggestions.indexOf(s)}
                    className={cn(
                      "flex w-full items-center gap-3 px-4 py-3 text-left text-sm",
                      activeSuggestion === suggestions.indexOf(s) ? "bg-t-bg" : "hover:bg-t-bg",
                    )}
                    onMouseEnter={() => setActiveSuggestion(suggestions.indexOf(s))}
                    onClick={() => selectSuggestion(suggestions.indexOf(s))}
                  >
                    <span className="text-xs font-semibold uppercase tracking-wide text-t-muted">
                      {s.type}
                    </span>
                    <span className="font-medium text-t-ink">{s.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="space-y-3 p-4">
              {recent.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">
                    Recent
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {recent.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => go(r)}
                        className="rounded-full border border-t-border px-3 py-1.5 text-sm font-medium text-t-ink hover:bg-t-bg"
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">
                  Popular
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {POPULAR.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => go(p)}
                      className="rounded-full border border-t-border px-3 py-1.5 text-sm font-medium text-t-ink hover:bg-t-bg"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <Link
                to="/explore/offers"
                search={{ ...filters, category: "coffee" }}
                className="block text-sm font-semibold text-t-primary"
                onClick={() => setOpen(false)}
              >
                Browse Coffee →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
