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
  type NewsItem,
} from "@/features/marketplace/data/news";
import { cn } from "@/shared/lib/utils";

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
    <section
      className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-5 sm:pt-14"
      aria-labelledby="news-heading"
    >
      <header>
        <h1
          id="news-heading"
          className="font-display text-4xl font-bold tracking-tight text-t-ink md:text-6xl"
        >
          Market news
        </h1>
        <p className="mt-2 max-w-lg text-t-muted sm:text-lg">
          Prices, harvests and trade updates on Ethiopian commodities.
        </p>
      </header>

      <div className="mt-6 flex flex-col gap-4 border-b border-t-border pb-5 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2.5" role="group" aria-label="News categories">
          {newsCategories.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={category === item}
              onClick={() => onCategoryChange(item)}
              className={cn(
                "rounded-full border px-5 py-1.5 text-sm transition-colors sm:text-base",
                category === item
                  ? "border-t-primary bg-t-primary font-semibold text-white"
                  : "border-t-border bg-transparent text-t-ink hover:border-t-primary hover:text-t-primary",
              )}
            >
              {item}
            </button>
          ))}
        </div>
        <label className="relative block md:w-80">
          <span className="sr-only">Search news</span>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-t-muted"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search news…"
            className="w-full rounded-full border border-t-border bg-t-surface py-2.5 text-t-ink pl-10 pr-10 text-sm outline-none transition-colors focus:border-t-primary [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-t-muted hover:bg-t-soft"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
        </label>
      </div>

      {loading && (
        <p className="sr-only" role="status">
          Loading stories…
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
            {loadError
              ? "News is unavailable right now"
              : filtered
                ? "No stories match"
                : "No news yet"}
          </p>
          <p className="mt-1 text-sm text-t-muted">
            {loadError ??
              (filtered ? "Try another word or topic." : "New stories will appear here.")}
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
              Show all stories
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
                  Latest stories
                </h2>
                <p className="text-sm text-t-muted sm:text-base" aria-live="polite">
                  {items.length} {items.length === 1 ? "story" : "stories"}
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
            {loadingMore ? "Loading stories…" : "Load more stories"}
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
      className="group mt-6 grid scroll-mt-24 overflow-hidden rounded-2xl border border-t-border bg-t-surface shadow-[var(--ank-elev)] md:grid-cols-[1.15fr_1fr]"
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
      className="group flex scroll-mt-24 flex-col overflow-hidden rounded-2xl border border-t-border bg-t-surface shadow-[var(--ank-elev)] transition-shadow duration-300 hover:shadow-[var(--ank-elev-hover)]"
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
    <div
      className={cn("relative overflow-hidden bg-gradient-to-br from-t-soft to-t-bg", className)}
    >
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

/** Every story has its own page, open to everyone. */
function ReadLink({ item, className }: { item: NewsItem; className?: string }) {
  return (
    <div className={className}>
      <Link
        to="/news/$newsId"
        params={{ newsId: item.id }}
        className="group/read inline-flex items-center gap-1 text-base font-semibold text-t-primary hover:underline"
      >
        Read story
        <ArrowUpRight
          className="h-4 w-4 transition-transform group-hover/read:-translate-y-0.5 group-hover/read:translate-x-0.5"
          aria-hidden
        />
      </Link>
    </div>
  );
}
