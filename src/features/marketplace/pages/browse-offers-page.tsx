import {
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { SORT_OPTIONS } from "@/features/marketplace/lib/sort-options";
import { MarketListingCard } from "@/features/marketplace/components/browse/market-listing-card";
import { FilterSheet } from "@/features/marketplace/components/browse/mobile-filter-sheet";
import { OffersSidebar } from "@/features/marketplace/components/offers-sidebar";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { ListingRowCard } from "@/features/marketplace/components/simple-home/listing-row-card";
import { FeaturedCarousel } from "@/features/marketplace/components/simple-home/featured-carousel";
import { MarketToolbar } from "@/features/marketplace/components/simple-home/market-toolbar";
import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import { useBrowseOffers, useFeaturedPosts } from "@/features/marketplace/hooks/use-browse-offers";
import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import { useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import type { CategoryId, OfferSearch, OfferSort } from "@/features/marketplace/types/commodity";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";
import { formatNumber } from "@/shared/i18n/translate";
import type { MessageKey } from "@/shared/i18n/use-language";
import { localName } from "@/features/marketplace/data/commodity-taxonomy";

type Intent = NonNullable<OfferSearch["intent"]>;

/** Listings per page (the API pages by the same size). */
const PRODUCTS_PER_PAGE = 12;
/** Listings in the featured banner. */
const FEATURED_COUNT = 6;

/** The two sides of the market: buyers browse sell offers, sellers browse buy requests. */
const SIDES = [
  { id: "sell", label: "browse.buy" },
  { id: "buy", label: "browse.sell" },
] as const satisfies readonly { id: Intent; label: MessageKey }[];

const RESULT_LABEL: Record<Intent, MessageKey> = {
  sell: "browse.result.sell",
  buy: "browse.result.buy",
  all: "browse.allListings",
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
  const { language, t, tp } = useLanguage();
  const [view, changeView] = useResultsView();
  /** Wide screens: the filter column starts open on the left; the visitor can hide it. */
  const [filtersOpen, setFiltersOpen] = useState(true);

  const featured = useFeaturedPosts(intent, FEATURED_COUNT);

  // Commodity pills: only those with listings on the chosen side, plus the chosen one.
  const counts = browse.categoryCounts;
  const categories = useMemo(
    () =>
      CATEGORIES.filter((c) => counts.has(c.id) || filters.category === c.id).map((c) => ({
        id: c.id,
        name: localName(c),
        count: counts.get(c.id) ?? 0,
      })),
    [counts, language, filters.category],
  );
  const sideTotal = useMemo(() => [...counts.values()].reduce((sum, n) => sum + n, 0), [counts]);
  const setCategory = (category: CategoryId | "all") =>
    browse.setFilters({ ...filters, category, product: "all" });

  /** The full marketplace shows straight away: every listing, narrowed by side, commodity and filters. */
  const showFilters = filtersOpen;

  // The API sends just this page, already filtered and sorted.
  const pageCount = browse.pageCount;
  const page = Math.min(browse.page, pageCount);
  const pageItems = browse.posts;
  // A page past the end (fewer results after a change, or an old link): go to the last one.
  const { setPage } = browse;
  const loaded = !browse.market.isPending && !browse.market.isFetching;
  useEffect(() => {
    if (loaded && browse.page > pageCount) setPage(pageCount);
  }, [loaded, browse.page, pageCount, setPage]);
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
  // Keyed on the results actually shown, so cards animate in once, when new results arrive
  // (not again for the old results the moment a filter is clicked).
  const resultsKey = `${browse.market.shownQuery}|${view}`;
  const updating = browse.market.isUpdating;

  const pending = browse.market.isPending;
  const failed = !pending && Boolean(browse.market.error);
  // Active filters as removable chips; the commodity pills show their own choice.
  const chips = browse.chips.filter((chip) => chip.key !== "category");

  return (
    <MarketplaceShell>
      <main id="main-content" className="pb-24 sm:pb-32">
        <h1 className="sr-only">{t("browse.title")}</h1>
        {/* Featured listings banner; follows the All / Buy / Sell switch below. */}
        <div className="page-container pt-6 sm:pt-8">
          <FeaturedCarousel
            posts={featured.posts}
            intent={intent}
            showPrices={showPrices}
            pending={featured.isPending}
          />
        </div>
        <div
          className={cn(
            "page-container pt-6 animate-in fade-in duration-300 motion-reduce:animate-none sm:pt-8",
            showFilters && "lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-8",
          )}
        >
          <section className="min-w-0" aria-labelledby="results-heading">
            {/* Which side of the market: everything, sell offers, or buy requests. */}
            <div className="flex justify-center pt-2 sm:pt-4">
              <div
                role="group"
                aria-label={t("browse.showListings")}
                className="inline-flex rounded-2xl border border-t-border bg-t-surface p-1.5 shadow-[var(--ank-elev)]"
              >
                {[{ id: "all" as const, label: "browse.allListings" as MessageKey }, ...SIDES].map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={intent === id}
                    onClick={() => browse.setIntent(id)}
                    className={cn(
                      "inline-flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors sm:px-6 sm:text-base",
                      intent === id
                        ? "bg-t-primary text-white shadow-sm"
                        : "text-t-muted hover:text-t-ink",
                    )}
                  >
                    {t(label)}
                    {!pending && (
                      <span
                        className={cn(
                          "text-xs font-normal tabular-nums",
                          intent === id ? "text-white/80" : "text-t-muted",
                        )}
                      >
                        {id === "all"
                          ? browse.intentCounts.sell + browse.intentCounts.buy
                          : browse.intentCounts[id]}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Commodity pills to narrow the listings. */}
            <div className="mx-auto mt-6 max-w-4xl">
              <MarketToolbar
                centered
                plain
                size="compact"
                categories={categories}
                allCount={sideTotal}
                active={filters.category && filters.category !== "all" ? filters.category : "all"}
                onCategoryChange={setCategory}
              />
            </div>

            {/* Listings use the full page width, like the rest of the site. */}
            <div className="pb-6">
              <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-t-border pt-6">
                <h2
                  id="results-heading"
                  className="mr-2 font-display text-lg font-bold text-t-ink sm:text-xl"
                  aria-live="polite"
                >
                  <span className="sr-only">{t(RESULT_LABEL[intent])} · </span>
                  {pending || failed
                    ? t("browse.opportunities")
                    : tp("browse.opportunityCount", browse.total)}
                </h2>
                {chips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => browse.removeFilter(chip.key)}
                    className="inline-flex items-center gap-1 rounded-full bg-t-soft px-3 py-1 text-xs font-semibold capitalize text-t-primary hover:bg-t-primary/15"
                  >
                    {chip.label}
                    <X className="h-3 w-3" aria-label={t("browse.removeFilter")} />
                  </button>
                ))}
                {browse.advancedCount > 0 && (
                  <button
                    type="button"
                    onClick={browse.reset}
                    className="text-xs font-semibold text-t-muted underline-offset-2 hover:text-t-ink hover:underline"
                  >
                    {t("common.clearAll")}
                  </button>
                )}
                <div className="ml-auto flex items-center gap-2">
                  {/* Wide screens: shows or hides the filter column beside the listings. */}
                  <button
                    type="button"
                    aria-expanded={filtersOpen}
                    aria-controls="market-filters"
                    onClick={() => setFiltersOpen((open) => !open)}
                    className={cn(
                      "hidden h-10 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold transition-colors lg:inline-flex",
                      filtersOpen
                        ? "border-t-primary/40 bg-t-soft text-t-primary hover:border-t-primary"
                        : "border-t-border bg-t-surface text-t-ink hover:border-t-primary",
                    )}
                  >
                    <SlidersHorizontal className="h-4 w-4" aria-hidden />
                    {t(filtersOpen ? "browse.hideFilters" : "common.filters")}
                    {browse.advancedCount > 0 && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 text-xs",
                          filtersOpen
                            ? "bg-t-primary text-white"
                            : "bg-t-primary/10 text-t-primary",
                        )}
                      >
                        {browse.advancedCount}
                      </span>
                    )}
                  </button>
                  {/* Phones and tablets: the same filters in a panel. */}
                  <div className="lg:hidden">
                    <FilterSheet
                      regionCounts={browse.regionCounts}
                      filters={filters}
                      onChange={browse.setFilters}
                      onReset={browse.reset}
                      resultCount={browse.total}
                      activeCount={browse.advancedCount}
                      onShowResults={() => revealResults(true)}
                    />
                  </div>
                  <ViewToggle view={view} onChange={changeView} />
                  <select
                    aria-label={t("browse.sortListings")}
                    value={browse.sort}
                    onChange={(e) => browse.setSort(e.target.value as OfferSort)}
                    className="h-10 rounded-xl border border-t-border bg-t-surface px-3 text-sm text-t-ink outline-none focus:border-t-primary"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {t(option.label)}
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
                    {tp("browse.newListings", browse.newCount)}
                  </button>
                </div>
              )}

              <div
                className={cn(
                  "relative mt-5 transition-opacity duration-200",
                  // The old results fade back while the new ones load, so a click visibly did something.
                  updating && "pointer-events-none opacity-50",
                )}
                aria-busy={updating}
              >
                {updating && (
                  <div
                    className="absolute inset-x-0 -top-3 h-0.5 overflow-hidden rounded-full bg-t-primary/15"
                    role="status"
                  >
                    <span className="sr-only">{t("browse.updating")}</span>
                    <div className="h-full w-1/3 animate-[ank-progress_1s_ease-in-out_infinite] rounded-full bg-t-primary motion-reduce:animate-none" />
                  </div>
                )}
                {pending ? (
                  <div
                    className={cn(
                      "grid gap-6 sm:grid-cols-2",
                      showFilters ? "lg:grid-cols-3 2xl:grid-cols-4" : "lg:grid-cols-4",
                    )}
                    role="status"
                  >
                    <span className="sr-only">{t("market.loadingListings")}</span>
                    {Array.from({ length: PRODUCTS_PER_PAGE }, (_, i) => (
                      <div key={i} className="h-72 animate-pulse rounded-2xl bg-t-soft" />
                    ))}
                  </div>
                ) : failed ? (
                  <EmptyCard
                    title={t("browse.loadFailed")}
                    text={t("browse.loadFailedHint")}
                  />
                ) : browse.total === 0 ? (
                  <EmptyCard
                    title={t(browse.marketEmpty ? "browse.noListings" : "browse.noMatch")}
                    text={t(browse.marketEmpty ? "market.noneYetHint" : "browse.noMatchHint")}
                    action={
                      browse.marketEmpty
                        ? undefined
                        : { label: t("browse.clearFilters"), onClick: browse.reset }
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
                        className={cn(
                          "grid gap-6 sm:grid-cols-2",
                          showFilters ? "lg:grid-cols-3 2xl:grid-cols-4" : "lg:grid-cols-4",
                        )}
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
          </section>

          {/* On the left of the listings on wide screens (open by default); phones use the Filters panel. */}
          {showFilters && (
            <aside
              id="market-filters"
              aria-label={t("common.filters")}
              className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-3xl border border-t-border bg-t-surface p-5 shadow-[var(--ank-elev)] animate-in fade-in slide-in-from-left-4 duration-300 motion-reduce:animate-none lg:order-first lg:block"
            >
              <OffersSidebar
                regionCounts={browse.regionCounts}
                filters={filters}
                onChange={browse.setFilters}
                onReset={browse.reset}
                resultCount={browse.total}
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
  const { t } = useLanguage();
  const step =
    "grid h-10 min-w-10 place-items-center rounded-full px-3 text-sm font-semibold transition-colors";
  return (
    <nav aria-label={t("browse.pages")} className="mt-10 flex flex-wrap items-center justify-center gap-1.5">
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
          <span className="hidden sm:inline">{t("common.previous")}</span>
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
            aria-label={t("browse.pageN", { n: item })}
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
          <span className="hidden sm:inline">{t("common.next")}</span>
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
  const { t } = useLanguage();
  const options = [
    { id: "grid", label: t("browse.gridView"), icon: LayoutGrid },
    { id: "list", label: t("browse.listView"), icon: List },
  ] as const;
  return (
    <div
      role="group"
      aria-label={t("browse.layout")}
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
