import { ArrowUp, ChevronLeft, ChevronRight, LayoutGrid, List, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { SORT_OPTIONS } from "@/features/marketplace/lib/sort-options";
import { FilterSheet } from "@/features/marketplace/components/browse/mobile-filter-sheet";
import { OffersSidebar } from "@/features/marketplace/components/offers-sidebar";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { FeaturedCarousel } from "@/features/marketplace/components/simple-home/featured-carousel";
import { ListingRowCard } from "@/features/marketplace/components/simple-home/listing-row-card";
import { ListingPhotoCard } from "@/features/marketplace/components/simple-home/listing-photo-card";
import { MarketToolbar } from "@/features/marketplace/components/simple-home/market-toolbar";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import { BROWSE_PAGE_SIZE, useBrowseOffers } from "@/features/marketplace/hooks/use-browse-offers";
import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import { useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import type { CategoryId, OfferSearch, OfferSort } from "@/features/marketplace/types/commodity";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

type Intent = NonNullable<OfferSearch["intent"]>;

const INTENTS: { id: Intent; label: string }[] = [
  { id: "sell", label: "Buy" },
  { id: "buy", label: "Sell" },
  { id: "all", label: "All" },
];

const RESULT_LABEL: Record<Intent, string> = {
  sell: "Products offered by sellers",
  buy: "Products buyers are looking for",
  all: "All listings",
};

/**
 * The marketplace, kept as simple as the home page: pick a side, tap a category,
 * search, and scan photo cards. Finer filters sit behind one "More filters" button.
 */
export function BrowseOffersPage() {
  const browse = useBrowseOffers();
  const { filters } = browse;
  const intent: Intent = filters.intent ?? "all";
  const { showPrices } = useShowPrices();
  const { savedIds, toggleSaved } = useSavedListings();
  const { language } = useLanguage();
  const [view, changeView] = useResultsView();

  // Every category gets a chip, with how many listings it has on the chosen side.
  const sidePosts = useMemo(
    () => browse.shownPosts.filter((post) => intent === "all" || post.intent === intent),
    [browse.shownPosts, intent],
  );
  const categories = useMemo(() => {
    const counts = new Map<CategoryId, number>();
    for (const post of sidePosts)
      counts.set(post.categoryId, (counts.get(post.categoryId) ?? 0) + 1);
    return CATEGORIES.map((c) => ({
      id: c.id,
      name: language === "am" && c.nameAm ? c.nameAm : c.name,
      count: counts.get(c.id) ?? 0,
    }));
  }, [sidePosts, language]);

  const setCategory = (category: CategoryId | "all") =>
    browse.setFilters({ ...filters, category, product: "all" });

  const pageCount = Math.max(1, Math.ceil(browse.posts.length / BROWSE_PAGE_SIZE));
  const page = Math.min(browse.page, pageCount);
  const pageItems = browse.posts.slice((page - 1) * BROWSE_PAGE_SIZE, page * BROWSE_PAGE_SIZE);
  const goToPage = (next: number) => {
    browse.setPage(next);
    document
      .getElementById("results-heading")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const pending = browse.market.isPending;
  const failed = !pending && Boolean(browse.market.error);
  // The search term shows as a removable chip; search itself is in the header.
  const chips = browse.chips.filter((chip) => chip.key !== "category");

  return (
    <MarketplaceShell>
      <main id="main-content" className="pb-16">
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-5 sm:pt-8">
          <h1 className="sr-only">Explore the market</h1>
          <FeaturedCarousel
            posts={browse.shownPosts}
            intent={intent}
            showPrices={showPrices}
            pending={browse.market.isPending}
          />
          <div className="mt-8 flex justify-center pb-6">
            <div
              className="inline-flex rounded-full bg-t-soft p-1.5 shadow-sm"
              role="group"
              aria-label="Which listings do you want to see?"
            >
              {INTENTS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={intent === option.id}
                  onClick={() => browse.setIntent(option.id)}
                  className={cn(
                    "rounded-full px-5 py-2.5 text-sm font-semibold transition-all sm:px-8 sm:py-3 sm:text-base",
                    intent === option.id
                      ? "bg-t-primary text-white shadow-md"
                      : "text-t-muted hover:text-t-ink",
                  )}
                >
                  {option.id === "all" ? "Everything" : `I want to ${option.label}`}
                  {!pending && (
                    <span className="ml-1.5 text-xs opacity-75">
                      {browse.intentCounts[option.id]}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto grid max-w-7xl items-start gap-8 px-4 sm:px-5 lg:grid-cols-[280px_minmax(0,1fr)]">
          <section className="min-w-0" aria-labelledby="results-heading">
            <MarketToolbar
              categories={categories}
              allCount={sidePosts.length}
              active={filters.category && filters.category !== "all" ? filters.category : "all"}
              onCategoryChange={setCategory}
              actions={
                <div className="lg:hidden">
                  <FilterSheet
                    posts={browse.shownPosts}
                    filters={filters}
                    onChange={browse.setFilters}
                    onReset={browse.reset}
                    resultCount={browse.posts.length}
                    activeCount={browse.advancedCount}
                  />
                </div>
              }
            />

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="results-heading" className="sr-only" aria-live="polite">
                  {RESULT_LABEL[intent]}
                  {!pending && !failed && ` · ${browse.posts.length.toLocaleString()} found`}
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
              </div>
              <div className="flex items-center gap-2">
                <ViewToggle view={view} onChange={changeView} />
                <label className="flex items-center gap-2 text-sm text-t-muted">
                  <span className="hidden sm:inline">Sort</span>
                  <select
                    value={browse.sort}
                    onChange={(e) => browse.setSort(e.target.value as OfferSort)}
                    className="rounded-full border border-t-border bg-t-surface px-3 py-1.5 text-sm text-t-ink outline-none focus:border-t-primary"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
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

            <div className="mt-6 sm:mt-8">
              {pending ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status">
                  <span className="sr-only">Loading listings</span>
                  {Array.from({ length: 6 }, (_, i) => (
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
                  title={browse.marketEmpty ? "No listings yet" : "Nothing matches these filters"}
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
                  {view === "list" ? (
                    <div className="space-y-4">
                      {pageItems.map((post) => (
                        <ListingRowCard
                          key={post.id}
                          post={post}
                          showPrices={showPrices}
                          saved={savedIds.includes(post.id)}
                          onToggleSave={toggleSaved}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {pageItems.map((post) => (
                        <ListingPhotoCard
                          key={post.id}
                          post={post}
                          size="compact"
                          showPrices={showPrices}
                          saved={savedIds.includes(post.id)}
                          onToggleSave={toggleSaved}
                        />
                      ))}
                    </div>
                  )}
                  {pageCount > 1 && (
                    <Pagination page={page} pageCount={pageCount} onChange={goToPage} />
                  )}
                </>
              )}
            </div>
          </section>

          {/* Always-visible filters on the left on wide screens; phones use the Filters sheet. */}
          <aside
            aria-label="Filters"
            className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-3xl border border-t-border bg-t-surface p-5 shadow-[var(--ank-elev)] lg:order-first lg:block"
          >
            <OffersSidebar
              posts={browse.shownPosts}
              filters={filters}
              onChange={browse.setFilters}
              onReset={browse.reset}
              resultCount={browse.posts.length}
            />
          </aside>
        </div>
      </main>
    </MarketplaceShell>
  );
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
