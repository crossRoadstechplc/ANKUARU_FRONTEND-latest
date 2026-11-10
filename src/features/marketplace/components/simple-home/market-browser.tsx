import { useMemo, useState } from "react";

import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import { MarketToolbar } from "@/features/marketplace/components/simple-home/market-toolbar";
import { ListingCarousel } from "@/features/marketplace/components/simple-home/listing-carousel";
import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import { useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import { regionLabel } from "@/features/marketplace/lib/commodity-labels";
import { discoveryIntent, type MarketplaceMode } from "@/features/marketplace/lib/marketplace-mode";
import type { CategoryId, MarketPost } from "@/features/marketplace/types/commodity";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/** Open listings first, then expired ones, so the status badge tells them apart. */
const VISIBLE_STATUSES = new Set<MarketPost["status"]>(["Active", "Closing Soon", "Expired"]);
const STATUS_ORDER: Record<MarketPost["status"], number> = {
  "Closing Soon": 0,
  Active: 0,
  Expired: 1,
  Closed: 2,
};

type Props = {
  mode: MarketplaceMode;
  onModeChange: (mode: MarketplaceMode) => void;
  posts: MarketPost[];
  isPending: boolean;
  error?: Error | null;
};

/** Buy/Sell toggle, category chips, a search box and the matching listings, all live. */
export function MarketBrowser({ mode, onModeChange, posts, isPending, error }: Props) {
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const { showPrices } = useShowPrices();
  const { language, t } = useLanguage();
  const { savedIds, toggleSaved } = useSavedListings();
  const intent = discoveryIntent(mode);

  const sidePosts = useMemo(
    () =>
      posts
        .filter((post) => post.intent === intent && VISIBLE_STATUSES.has(post.status))
        .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]),
    [posts, intent],
  );

  // Only offer chips for categories that actually have listings on this side.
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

  const results = useMemo(
    () => sidePosts.filter((post) => category === "all" || post.categoryId === category),
    [sidePosts, category],
  );

  const changeMode = (next: MarketplaceMode) => {
    setCategory("all");
    onModeChange(next);
  };

  return (
    <>
      <section
        id="market"
        className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-6 pt-10 text-center sm:px-5 sm:pb-8 sm:pt-14"
      >
        <h2 className="font-display text-3xl font-bold text-t-ink sm:text-4xl md:text-5xl">
          {t("market.titleBefore")}
          <span className="italic text-t-primary">{t("market.titleAccent")}</span>
          {t("market.titleAfter")}
        </h2>
        <div
          className="mx-auto mt-6 grid w-full max-w-sm grid-cols-2 rounded-full bg-t-soft p-1.5 shadow-sm sm:mt-8 sm:inline-flex sm:w-auto sm:max-w-none"
          role="group"
          aria-label="What do you want to do?"
        >
          {(["buy", "sell"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={mode === option}
              onClick={() => changeMode(option)}
              className={cn(
                "rounded-full px-3 py-3 text-sm font-semibold transition-all sm:px-10 sm:text-base",
                mode === option
                  ? "bg-t-primary text-white shadow-md"
                  : "text-t-muted hover:text-t-ink",
              )}
            >
              {option === "buy" ? t("market.iWantToBuy") : t("market.iWantToSell")}
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-5" aria-label="Listings">
        <div className="mb-8 sm:mb-12">
          <MarketToolbar
            plain
            categories={categories}
            allCount={sidePosts.length}
            active={category}
            onCategoryChange={setCategory}
          />
        </div>

        <p className="sr-only" aria-live="polite">
          {mode === "buy" ? "Products offered by sellers" : "Products buyers are looking for"}
          {!isPending && ` · ${results.length} found`}
        </p>

        {isPending ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="status">
            <span className="sr-only">Loading listings</span>
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="h-96 animate-pulse rounded-3xl bg-t-soft" />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-3xl border border-red-200 bg-red-50 px-6 py-10 text-sm text-red-800"
          >
            Listings could not be loaded: {error.message}
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-t-border bg-t-surface px-6 py-14 text-center">
            <p className="text-lg font-semibold text-t-ink">
              {sidePosts.length === 0
                ? intent === "sell"
                  ? t("market.noneYetSell")
                  : t("market.noneYetBuy")
                : t("market.noneInCategory")}
            </p>
            <p className="mt-1 text-sm text-t-muted">
              {sidePosts.length === 0 ? t("market.noneYetHint") : t("market.noneInCategoryHint")}
            </p>
            {sidePosts.length > 0 && (
              <button
                type="button"
                onClick={() => setCategory("all")}
                className="mt-5 rounded-full bg-t-primary px-6 py-2.5 text-sm font-semibold text-white"
              >
                {t("market.showAll")}
              </button>
            )}
          </div>
        ) : (
          // Remount per side and category so the carousel starts at the first card.
          <ListingCarousel
            key={`${mode}-${category}`}
            posts={results}
            showPrices={showPrices}
            savedIds={savedIds}
            onToggleSave={toggleSaved}
          />
        )}
      </section>
    </>
  );
}

export function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-4 py-1.5 text-sm transition-colors",
        active
          ? "border-t-primary bg-t-primary text-white"
          : "border-t-border bg-t-surface text-t-ink hover:border-t-primary",
      )}
    >
      {children}
    </button>
  );
}
