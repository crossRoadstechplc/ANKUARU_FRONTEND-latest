import { Link } from "@tanstack/react-router";
import { FALLBACK_IMAGE } from "@/features/marketplace/lib/fallback-images";
import { FallbackImage } from "@/shared/components/ui/fallback-image";
import { ArrowUpRight, Newspaper, Search, X } from "lucide-react";
import { useState } from "react";

import {
  formatNewsDate,
  newsCategories,
  newsItems,
  type NewsCategory,
  type NewsItem, newsCategoryLabel } from "@/features/marketplace/data/news";
import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";

type NewsFeedProps = {
  category: NewsCategory | "All";
  onCategoryChange: (category: NewsCategory | "All") => void;
  items?: NewsItem[];
  loading?: boolean;
  loadError?: string | null;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
};

/** The news page, kept simple: pick a topic, search, read. */
export function NewsFeed({
  category,
  onCategoryChange,
  items: sourceItems = newsItems,
  loading = false,
  loadError,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
}: NewsFeedProps) {
  const { t, tp } = useLanguage();
  const [query, setQuery] = useState("");
  const searchTerm = query.trim().toLowerCase();
  const items = sourceItems
    .filter((item) => category === "All" || item.category === category)
    .filter((item) =>
      `${item.title} ${item.titleAm ?? ""} ${item.summary} ${item.category}`
        .toLowerCase()
        .includes(searchTerm),
    )
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  const featured = items.find((item) => item.featured) ?? items[0];
  const rest = items.filter((item) => item.id !== featured?.id);
  const filtered = category !== "All" || Boolean(searchTerm);

  return (
    <section className="page-container pb-20 pt-6 sm:pt-8" aria-labelledby="news-heading">
      <h1 id="news-heading" className="sr-only">
        {t("news.title")}
      </h1>

      <div className="flex flex-wrap items-center gap-2 border-b border-t-border pb-4">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("news.categories")}>
          {newsCategories.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={category === item}
              onClick={() => onCategoryChange(item)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                category === item
                  ? "border-t-primary bg-t-primary text-white"
                  : "border-t-border bg-transparent text-t-ink hover:border-t-primary hover:text-t-primary",
              )}
            >
              {item === "All" ? t("common.all") : newsCategoryLabel(item)}
            </button>
          ))}
        </div>
        <label className="relative ml-auto block w-48">
          <span className="sr-only">{t("news.search")}</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-t-muted"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("common.searchPlaceholder")}
            className="w-full rounded-full border border-t-border bg-t-surface py-1.5 pl-8 pr-8 text-xs text-t-ink outline-none transition-colors focus:border-t-primary [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query && (
            <button
              type="button"
              aria-label={t("res.clearSearch")}
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center rounded-full text-t-muted hover:bg-t-soft"
            >
              <X className="h-3 w-3" aria-hidden />
            </button>
          )}
        </label>
      </div>

      {loading && (
        <p className="sr-only" role="status">
          {t("news.loadingStories")}
        </p>
      )}

      {loading ? (
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          <div className="h-80 animate-pulse rounded-2xl bg-t-soft md:col-span-3" />
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-t-soft" />
          ))}
        </div>
      ) : !featured ? (
        <div className="mt-6 rounded-3xl border border-dashed border-t-border bg-t-surface px-6 py-16 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-t-soft text-t-primary">
            <Newspaper className="h-6 w-6" aria-hidden />
          </span>
          <p className="mt-4 text-lg font-semibold text-t-ink">
            {t(loadError ? "news.unavailable" : filtered ? "news.noneMatch" : "news.noneYet")}
          </p>
          <p className="mt-1 text-sm text-t-muted">
            {loadError ??
              t(filtered ? "news.noneMatchHint" : "news.noneYetHint")}
          </p>
          {filtered && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                onCategoryChange("All");
              }}
              className="mt-5 rounded-full bg-t-primary px-6 py-2.5 text-sm font-semibold text-white"
            >
              {t("news.showAll")}
            </button>
          )}
        </div>
      ) : (
        <>
          <FeaturedStory item={featured} />
          {rest.length > 0 && (
            <>
              <div className="mt-10 flex items-end justify-between gap-3 border-b border-t-border pb-4">
                <h2 className="font-display text-2xl font-bold tracking-tight text-t-ink sm:text-4xl">
                  {t("news.latest")}
                </h2>
                <p className="text-sm text-t-muted sm:text-base" aria-live="polite">
                  {tp("news.count", items.length)}
                </p>
              </div>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((item) => (
                  <StoryCard key={item.id} item={item} />
                ))}
              </div>
            </>
          )}
        </>
      )}
      {!loading && hasMore && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={loadingMore}
            className="rounded-full border border-t-border bg-t-surface px-6 py-3 text-sm font-semibold text-t-ink transition-colors hover:border-t-primary hover:text-t-primary disabled:cursor-wait disabled:opacity-60"
          >
            {t(loadingMore ? "news.loadingStories" : "news.loadMore")}
          </button>
        </div>
      )}
    </section>
  );
}

function FeaturedStory({ item }: { item: NewsItem }) {
  return (
    <article
      id={item.id}
      aria-labelledby={`${item.id}-title`}
      className="group relative mt-6 grid scroll-mt-24 overflow-hidden rounded-2xl border border-t-border bg-t-surface shadow-[var(--ank-elev)] md:grid-cols-[1.15fr_1fr]"
    >
      <StoryImage item={item} className="aspect-[16/10] md:aspect-auto md:min-h-80" />
      <div className="flex flex-col justify-center p-6 sm:p-8">
        <StoryMeta item={item} />
        <h2
          id={`${item.id}-title`}
          className="mt-3 line-clamp-3 font-display text-xl font-bold leading-snug text-t-ink sm:text-2xl"
        >
          {item.title}
        </h2>
        {item.titleAm && item.titleAm.trim() !== item.title.trim() && (
          <p lang="am" className="mt-1.5 line-clamp-2 font-semibold leading-snug text-t-ink/80">
            {item.titleAm}
          </p>
        )}
        {item.period && <p className="mt-1 text-sm font-medium text-t-muted">{item.period}</p>}
        <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-t-muted">{item.summary}</p>
        <ReadLink item={item} className="mt-5" />
      </div>
    </article>
  );
}

function StoryCard({ item }: { item: NewsItem }) {
  return (
    <article
      id={item.id}
      aria-labelledby={`${item.id}-title`}
      className="group relative flex scroll-mt-24 flex-col overflow-hidden rounded-2xl border border-t-border bg-t-surface shadow-[var(--ank-elev)] transition-shadow duration-300 hover:shadow-[var(--ank-elev-hover)]"
    >
      <StoryImage item={item} className="aspect-[16/9]" />
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <StoryMeta item={item} />
        <h3
          id={`${item.id}-title`}
          className="mt-2 line-clamp-2 font-display text-base font-bold leading-snug text-t-ink sm:text-lg"
        >
          {item.title}
        </h3>
        <ReadLink item={item} className="mt-auto pt-4" />
      </div>
    </article>
  );
}

function StoryImage({ item, className }: { item: NewsItem; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-t-soft", className)}>
      {/* Stories without a usable photo get the generic news illustration. */}
      <FallbackImage
        src={item.imageUrl}
        fallback={FALLBACK_IMAGE.news}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
    </div>
  );
}

function StoryMeta({ item }: { item: NewsItem }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-xs uppercase tracking-wide sm:text-sm">
      <time dateTime={item.publishedAt} className="text-t-muted">
        {formatNewsDate(item.publishedAt)}
      </time>
    </p>
  );
}

/**
 * Every story has its own page, open to everyone. The link covers its whole
 * card (a stretched link), so a click anywhere on the card opens the story.
 */
function ReadLink({ item, className }: { item: NewsItem; className?: string }) {
  const { t } = useLanguage();
  return (
    <div className={className}>
      <Link
        to="/news/$newsId"
        params={{ newsId: item.id }}
        className="group/read inline-flex items-center gap-1 text-base font-semibold text-t-primary after:absolute after:inset-0 after:rounded-2xl after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-t-primary group-hover:underline"
      >
        {t("news.readStory")}
        <ArrowUpRight
          className="h-4 w-4 transition-transform group-hover/read:-translate-y-0.5 group-hover/read:translate-x-0.5"
          aria-hidden
        />
      </Link>
    </div>
  );
}
