import {
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  PackageSearch,
  SlidersHorizontal,
  Store,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { SORT_OPTIONS } from "@/features/marketplace/lib/sort-options";
import { CommodityTiles } from "@/features/marketplace/components/browse/commodity-tiles";
import { MarketListingCard } from "@/features/marketplace/components/browse/market-listing-card";
import { FilterSheet } from "@/features/marketplace/components/browse/mobile-filter-sheet";
import { OffersSidebar } from "@/features/marketplace/components/offers-sidebar";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { ListingRowCard } from "@/features/marketplace/components/simple-home/listing-row-card";
import { MarketToolbar } from "@/features/marketplace/components/simple-home/market-toolbar";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import { useBrowseOffers } from "@/features/marketplace/hooks/use-browse-offers";
import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import { useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import type { CategoryId, OfferSearch, OfferSort } from "@/features/marketplace/types/commodity";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

type Intent = NonNullable<OfferSearch["intent"]>;

/** One calm row of three listings per page. */
const PRODUCTS_PER_PAGE = 3;

/** The two sides of the market; with neither chosen, both are listed. */
/** The visitor's choice: buyers browse sell offers, sellers browse buy requests. */
const SIDES = [
  {
    id: "sell",
    label: "I want to buy",
    hint: "See what sellers are offering",
    unit: "offers",
    action: "Start buying",
    icon: PackageSearch,
    // The same colours as the home page cards: buying is green, selling is orange.
    tone: { solid: "bg-t-primary", text: "text-t-primary", border: "hover:border-t-primary/60" },
  },
  {
    id: "buy",
    label: "I want to sell",
    hint: "See what buyers are looking for",
    unit: "requests",
    action: "Start selling",
    icon: Store,
    tone: { solid: "bg-t-cta", text: "text-t-cta", border: "hover:border-t-cta/60" },
  },
] as const satisfies readonly {
  id: Intent;
  label: string;
  hint: string;
  unit: string;
  action: string;
  icon: unknown;
  tone: { solid: string; text: string; border: string };
}[];

const RESULT_LABEL: Record<Intent, string> = {
  sell: "Products offered by sellers",
  buy: "Products buyers are looking for",
  all: "All listings",
};

/**
 * The marketplace, top to bottom: search (with the sell/buy switch, view and
 * sort), then the commodity pills, then the listings, with filters beside them.
 */
export function BrowseOffersPage() {
  const browse = useBrowseOffers();
  const { filters } = browse;
  const intent: Intent = filters.intent ?? "all";
  const { showPrices } = useShowPrices();
  const { savedIds, toggleSaved } = useSavedListings();
  const { language } = useLanguage();
  const [view, changeView] = useResultsView();
  /** Wide screens: the filter column shows only after the visitor asks for it. */
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Commodity pills: only those with listings on the chosen side, plus the chosen one.
  const sidePosts = useMemo(
    () => browse.shownPosts.filter((post) => intent === "all" || post.intent === intent),
    [browse.shownPosts, intent],
  );
  const categories = useMemo(() => {
    const counts = new Map<CategoryId, number>();
    for (const post of sidePosts)
      counts.set(post.categoryId, (counts.get(post.categoryId) ?? 0) + 1);
    return CATEGORIES.filter((c) => counts.has(c.id) || filters.category === c.id).map((c) => ({
      id: c.id,
      name: language === "am" && c.nameAm ? c.nameAm : c.name,
      count: counts.get(c.id) ?? 0,
    }));
  }, [sidePosts, language, filters.category]);
  const setCategory = (category: CategoryId | "all") =>
    browse.setFilters({ ...filters, category, product: "all" });

  /** Commodity pills appear once a side of the market is chosen. */
  const sideChosen = intent !== "all";
  const categoryChosen = Boolean(filters.category) && filters.category !== "all";
  /** Listings appear once a commodity is picked on a side, or straight away for a search. */
  const showProducts = Boolean(filters.q?.trim()) || (sideChosen && categoryChosen);
  const showFilters = filtersOpen && showProducts;

  const pageCount = Math.max(1, Math.ceil(browse.posts.length / PRODUCTS_PER_PAGE));
  const page = Math.min(browse.page, pageCount);
  const pageItems = browse.posts.slice((page - 1) * PRODUCTS_PER_PAGE, page * PRODUCTS_PER_PAGE);
  const goToPage = (next: number) => {
    browse.setPage(next);
    document
      .getElementById("results-heading")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  // A filter change updates the results, so bring them into view if they are off screen.
  const { page: _page, sort: _sort, ...filterOnly } = filters;
  const filterKey = JSON.stringify(filterOnly);
  const lastFilterKey = useRef(filterKey);
  useEffect(() => {
    if (lastFilterKey.current === filterKey) return;
    lastFilterKey.current = filterKey;
    revealResults();
  }, [filterKey]);
  const resultsKey = `${filterKey}|${browse.sort}|${page}|${view}`;

  const pending = browse.market.isPending;
  const failed = !pending && Boolean(browse.market.error);
  // Active filters as removable chips; the commodity pills show their own choice.
  const chips = browse.chips.filter((chip) => chip.key !== "category");

  return (
    <MarketplaceShell>
      <main id="main-content" className="pb-24 sm:pb-32">
        <h1 className="sr-only">Explore the market</h1>
        <div
          className={cn(
            "mx-auto max-w-7xl px-4 pt-6 animate-in fade-in duration-300 motion-reduce:animate-none sm:px-5 sm:pt-8",
            showFilters && "lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-8",
          )}
        >
          <section className="min-w-0" aria-labelledby="results-heading">
            {/* Step by step: a side of the market, then a commodity; listings come last. */}
            {!sideChosen ? (
              <div className="mx-auto max-w-4xl pt-6 animate-in fade-in duration-300 motion-reduce:animate-none sm:pt-12">
                <h2 className="sr-only">What do you want to do?</h2>
                {/* The same cards as the home page, so both ways in look and read alike. */}
                <div className="grid gap-5 sm:grid-cols-2">
                  {SIDES.map(({ id, label, hint, unit, action, icon: Icon, tone }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => browse.setIntent(id)}
                      className={cn(
                        "group flex flex-col rounded-3xl border border-t-border bg-t-surface p-7 text-left shadow-[var(--ank-elev)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary sm:p-9",
                        tone.border,
                      )}
                    >
                      <span
                        className={cn(
                          "grid h-12 w-12 place-items-center rounded-2xl text-white shadow-sm transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none",
                          tone.solid,
                        )}
                      >
                        <Icon className="h-6 w-6" aria-hidden />
                      </span>
                      <span className="mt-5 font-display text-2xl font-bold text-t-ink sm:text-3xl">
                        {label}
                      </span>
                      <span className="mt-1.5 text-sm text-t-muted sm:text-base">{hint}</span>
                      <span className="mt-8 flex w-full items-center justify-between gap-3">
                        <span className="text-sm text-t-muted">
                          {pending ? (
                            "\u00a0"
                          ) : (
                            <>
                              <strong className={cn("text-base font-bold tabular-nums", tone.text)}>
                                {browse.intentCounts[id].toLocaleString()}
                              </strong>{" "}
                              {unit} available
                            </>
                          )}
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold text-white shadow-sm",
                            tone.solid,
                          )}
                        >
                          {action}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex justify-center pt-2 sm:pt-4">
                <div
                  role="group"
                  aria-label="What do you want to do?"
                  className="inline-flex rounded-2xl border border-t-border bg-t-surface p-1.5 shadow-[var(--ank-elev)]"
                >
                  {SIDES.map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={intent === id}
                      // Tapping the chosen side again goes back to the two large choices.
                      onClick={() => browse.setIntent(intent === id ? "all" : id)}
                      className={cn(
                        "inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors sm:px-6 sm:text-base",
                        intent === id
                          ? "bg-t-primary text-white shadow-sm"
                          : "text-t-muted hover:text-t-ink",
                      )}
                    >
                      {label}
                      {!pending && (
                        <span
                          className={cn(
                            "text-xs font-normal tabular-nums",
                            intent === id ? "text-white/80" : "text-t-muted",
                          )}
                        >
                          {browse.intentCounts[id]}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2: large commodity tiles until one is picked, then quick-switch pills. */}
            {sideChosen && !categoryChosen && (
              <CommodityTiles
                commodities={categories}
                buying={intent === "sell"}
                onPick={setCategory}
              />
            )}
            {sideChosen && categoryChosen && (
              <div className="animate-in fade-in slide-in-from-top-1 duration-300 motion-reduce:animate-none">
                <div className="mx-auto mt-6 max-w-4xl">
                  <MarketToolbar
                    centered
                    plain
                    size="compact"
                    categories={categories}
                    allCount={sidePosts.length}
                    active={
                      filters.category && filters.category !== "all" ? filters.category : "all"
                    }
                    hideAll
                    onCategoryChange={setCategory}
                  />
                </div>
              </div>
            )}

            {/* Listings sit in a centred column with room around them (full width beside open filters). */}
            {showProducts && (
              <div className={cn("pb-6", !showFilters && "mx-auto max-w-6xl")}>
                <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-t-border pt-6">
                  <h2
                    id="results-heading"
                    className="mr-2 font-display text-lg font-bold text-t-ink sm:text-xl"
                    aria-live="polite"
                  >
                    <span className="sr-only">{RESULT_LABEL[intent]} · </span>
                    {pending || failed
                      ? "Trading opportunities"
                      : `${browse.posts.length.toLocaleString()} trading ${browse.posts.length === 1 ? "opportunity" : "opportunities"}`}
                  </h2>
                  {chips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => browse.removeFilter(chip.key)}
                      className="inline-flex items-center gap-1 rounded-full bg-t-soft px-3 py-1 text-xs font-semibold capitalize text-t-primary hover:bg-t-primary/15"
                    >
                      {chip.label}
                      <X className="h-3 w-3" aria-label="Remove filter" />
                    </button>
                  ))}
                  {browse.advancedCount > 0 && (
                    <button
                      type="button"
                      onClick={browse.reset}
                      className="text-xs font-semibold text-t-muted underline-offset-2 hover:text-t-ink hover:underline"
                    >
                      Clear all
                    </button>
                  )}
                  <div className="ml-auto flex items-center gap-2">
                    {/* Wide screens: opens the filter column beside the listings. */}
                    <button
                      type="button"
                      aria-expanded={filtersOpen}
                      aria-controls="market-filters"
                      onClick={() => setFiltersOpen((open) => !open)}
                      className={cn(
                        "hidden h-10 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold transition-colors lg:inline-flex",
                        filtersOpen
                          ? "border-t-primary bg-t-primary text-white"
                          : "border-t-border bg-t-surface text-t-ink hover:border-t-primary",
                      )}
                    >
                      <SlidersHorizontal className="h-4 w-4" aria-hidden />
                      {filtersOpen ? "Hide filters" : "Filters"}
                      {browse.advancedCount > 0 && (
                        <span
                          className={cn(
                            "rounded-full px-1.5 text-xs",
                            filtersOpen ? "bg-white/20" : "bg-t-primary/10 text-t-primary",
                          )}
                        >
                          {browse.advancedCount}
                        </span>
                      )}
                    </button>
                    {/* Phones and tablets: the same filters in a panel. */}
                    <div className="lg:hidden">
                      <FilterSheet
                        posts={browse.shownPosts}
                        filters={filters}
                        onChange={browse.setFilters}
                        onReset={browse.reset}
                        resultCount={browse.posts.length}
                        activeCount={browse.advancedCount}
                        onShowResults={() => revealResults(true)}
                      />
                    </div>
                    <ViewToggle view={view} onChange={changeView} />
                    <select
                      aria-label="Sort listings"
                      value={browse.sort}
                      onChange={(e) => browse.setSort(e.target.value as OfferSort)}
                      className="h-10 rounded-xl border border-t-border bg-t-surface px-3 text-sm text-t-ink outline-none focus:border-t-primary"
                    >
                      {SORT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {browse.newCount > 0 && (
                  <div className="mt-4 flex justify-center">
                    <button
                      type="button"
                      onClick={browse.showNewListings}
                      className="inline-flex items-center gap-1.5 rounded-full bg-t-primary px-4 py-2 text-xs font-semibold text-white shadow-md"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden />
                      {browse.newCount} new {browse.newCount === 1 ? "listing" : "listings"} · Show
                    </button>
                  </div>
                )}

                <div className="mt-5">
                  {pending ? (
                    <div className={cn("grid gap-6 sm:grid-cols-2 lg:grid-cols-3")} role="status">
                      <span className="sr-only">Loading listings</span>
                      {Array.from({ length: PRODUCTS_PER_PAGE }, (_, i) => (
                        <div key={i} className="h-72 animate-pulse rounded-2xl bg-t-soft" />
                      ))}
                    </div>
                  ) : failed ? (
                    <EmptyCard
                      title="We couldn't load the market"
                      text="Check your connection and try again in a moment."
                    />
                  ) : browse.posts.length === 0 ? (
                    <EmptyCard
                      title={
                        browse.marketEmpty ? "No listings yet" : "Nothing matches these filters"
                      }
                      text={
                        browse.marketEmpty
                          ? "New listings will show up here as soon as they're posted."
                          : "Try another word, pick a different category, or clear the filters."
                      }
                      action={
                        browse.marketEmpty
                          ? undefined
                          : { label: "Clear filters", onClick: browse.reset }
                      }
                    />
                  ) : (
                    <>
                      {/* A new key per result set replays the entrance below on every filter, sort or page change. */}
                      {view === "list" ? (
                        <div key={resultsKey} className="space-y-4">
                          {pageItems.map((post, index) => (
                            <div key={post.id} className={ENTER} style={enterDelay(index)}>
                              <ListingRowCard
                                post={post}
                                showPrices={showPrices}
                                saved={savedIds.includes(post.id)}
                                onToggleSave={toggleSaved}
                              />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div
                          key={resultsKey}
                          className={cn("grid gap-6 sm:grid-cols-2 lg:grid-cols-3")}
                        >
                          {pageItems.map((post, index) => (
                            <div key={post.id} className={ENTER} style={enterDelay(index)}>
                              <MarketListingCard
                                post={post}
                                showPrices={showPrices}
                                saved={savedIds.includes(post.id)}
                                onToggleSave={toggleSaved}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                      {pageCount > 1 && (
                        <Pagination page={page} pageCount={pageCount} onChange={goToPage} />
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Shown beside the listings once the visitor opens it; phones use the Filters panel. */}
          {showFilters && (
            <aside
              id="market-filters"
              aria-label="Filters"
              className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-3xl border border-t-border bg-t-surface p-5 shadow-[var(--ank-elev)] animate-in fade-in slide-in-from-left-4 duration-300 motion-reduce:animate-none lg:order-first lg:block"
            >
              <OffersSidebar
                posts={browse.shownPosts}
                filters={filters}
                onChange={browse.setFilters}
                onReset={browse.reset}
                resultCount={browse.posts.length}
              />
            </aside>
          )}
        </div>
      </main>
    </MarketplaceShell>
  );
}

/** Each result card fades and rises in; nothing moves for reduced-motion users. */
const ENTER =
  "animate-in fade-in slide-in-from-bottom-3 duration-300 ease-out fill-mode-both motion-reduce:animate-none";

/** Cards follow one another in quick succession, capped so the last ones never lag. */
const enterDelay = (index: number) => ({ animationDelay: `${Math.min(index, 8) * 40}ms` });

/** Below the sticky site header, with a little breathing room. */
const HEADER_OFFSET = 76;

/**
 * Scrolls the results heading to just under the header when it is off screen
 * (or always, with `force`), so a filter change is never applied out of sight.
 */
function revealResults(force = false) {
  const heading = document.getElementById("results-heading");
  if (!heading) return;
  const top = heading.getBoundingClientRect().top;
  const visible = top >= HEADER_OFFSET && top <= window.innerHeight * 0.6;
  if (visible && !force) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({
    top: window.scrollY + top - HEADER_OFFSET,
    behavior: reduced ? "auto" : "smooth",
  });
}

function EmptyCard({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: { label: string; onClick: () => void } | undefined;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-t-border bg-t-surface px-6 py-14 text-center">
      <p className="text-lg font-semibold text-t-ink">{title}</p>
      <p className="mt-1 text-sm text-t-muted">{text}</p>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-5 rounded-full bg-t-primary px-6 py-2.5 text-sm font-semibold text-white"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

/** 1 … 4 5 6 … 12: first, last, and the pages around the current one. */
function pageList(page: number, count: number): (number | "gap")[] {
  const wanted = new Set([1, count, page - 1, page, page + 1].filter((n) => n >= 1 && n <= count));
  const sorted = [...wanted].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1]! > 1) out.push("gap");
    out.push(n);
  });
  return out;
}

function Pagination({
  page,
  pageCount,
  onChange,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}) {
  const step =
    "grid h-10 min-w-10 place-items-center rounded-full px-3 text-sm font-semibold transition-colors";
  return (
    <nav aria-label="Pages" className="mt-10 flex flex-wrap items-center justify-center gap-1.5">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        className={cn(
          step,
          "gap-1 border border-t-border bg-t-surface text-t-ink hover:border-t-primary disabled:pointer-events-none disabled:opacity-40",
        )}
      >
        <span className="inline-flex items-center gap-1">
          <ChevronLeft className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">Previous</span>
        </span>
      </button>
      {pageList(page, pageCount).map((item, i) =>
        item === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-t-muted" aria-hidden>
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-label={`Page ${item}`}
            aria-current={item === page ? "page" : undefined}
            onClick={() => onChange(item)}
            className={cn(
              step,
              item === page ? "bg-t-primary text-white shadow-md" : "text-t-ink hover:bg-t-soft",
            )}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page === pageCount}
        className={cn(
          step,
          "border border-t-border bg-t-surface text-t-ink hover:border-t-primary disabled:pointer-events-none disabled:opacity-40",
        )}
      >
        <span className="inline-flex items-center gap-1">
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden />
        </span>
      </button>
    </nav>
  );
}

type ResultsView = "grid" | "list";
const VIEW_KEY = "ankuaru-results-view";

/** Grid or list, remembered on this device (falls back to grid when storage is unavailable). */
function useResultsView(): [ResultsView, (view: ResultsView) => void] {
  const [view, setView] = useState<ResultsView>("grid");
  useEffect(() => {
    try {
      if (localStorage.getItem(VIEW_KEY) === "list") setView("list");
    } catch {
      // Private mode or blocked storage: stay on grid.
    }
  }, []);
  const change = (next: ResultsView) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // Not remembered, but still switched for this visit.
    }
  };
  return [view, change];
}

function ViewToggle({
  view,
  onChange,
}: {
  view: ResultsView;
  onChange: (view: ResultsView) => void;
}) {
  const options = [
    { id: "grid", label: "Grid view", icon: LayoutGrid },
    { id: "list", label: "List view", icon: List },
  ] as const;
  return (
    <div
      role="group"
      aria-label="Layout"
      className="flex items-center rounded-full border border-t-border bg-t-surface p-1"
    >
      {options.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={view === id}
          aria-label={label}
          title={label}
          onClick={() => onChange(id)}
          className={cn(
            "grid h-8 w-8 place-items-center rounded-full transition-colors",
            view === id ? "bg-t-primary text-white shadow-sm" : "text-t-muted hover:text-t-ink",
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </button>
      ))}
    </div>
  );
}
