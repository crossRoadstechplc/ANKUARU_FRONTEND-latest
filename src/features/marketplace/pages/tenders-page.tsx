import { Link } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Clock3, FileText, Search, X } from "lucide-react";
import { useState } from "react";

import { CONTENT_PAGE_SIZE, fetchPublicTendersPage } from "@/features/admin/api/content.api";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { formatNewsDate, type NewsItem } from "@/features/marketplace/data/news";
import { queryKeys } from "@/shared/api/query-keys";

export function TendersPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const tenders = useInfiniteQuery({
    queryKey: queryKeys.content.tenderPages,
    queryFn: ({ pageParam }) => fetchPublicTendersPage(CONTENT_PAGE_SIZE, pageParam ?? undefined),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
  const items = tenders.data?.pages.flatMap((page) => page.items) ?? [];
  const categories = [...new Set(items.map((item) => item.category))].sort();
  const term = search.trim().toLowerCase();
  const filtered = items.filter((item) => {
    const matchesSearch =
      !term ||
      `${item.title} ${item.summary} ${item.source} ${item.category}`.toLowerCase().includes(term);
    return matchesSearch && (category === "All" || item.category === category);
  });

  return (
    <MarketplaceShell>
      <main id="main-content" className="pb-20">
        <div className="border-b border-t-border/60 bg-t-surface">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-5 sm:py-14">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-t-primary/10 text-t-primary">
                <FileText className="h-6 w-6" aria-hidden />
              </span>
              <div>
                <h1 className="font-display text-3xl font-bold text-t-ink sm:text-4xl">Tenders</h1>
                <p className="mt-1 text-sm text-t-muted">
                  Published procurement opportunities across the market
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-t-border bg-t-bg px-4 py-2.5">
                <Search className="h-4 w-4 shrink-0 text-t-muted" aria-hidden />
                <input
                  type="search"
                  placeholder="Search tenders…"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-sm text-t-ink outline-none placeholder:text-t-muted"
                />
                {search && (
                  <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
                    <X className="h-4 w-4 text-t-muted" aria-hidden />
                  </button>
                )}
              </div>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                aria-label="Filter by category"
                className="rounded-full border border-t-border bg-t-surface px-4 py-2.5 text-sm text-t-ink outline-none focus:border-t-primary"
              >
                <option value="All">All categories</option>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-5">
          <p className="mb-6 text-sm text-t-muted" role="status" aria-live="polite">
            {tenders.isPending
              ? "Loading tenders…"
              : `${filtered.length} ${filtered.length === 1 ? "tender" : "tenders"} shown`}
          </p>
          {tenders.error ? (
            <p role="alert" className="text-sm text-red-600">
              Tenders could not be loaded: {tenders.error.message}
            </p>
          ) : tenders.isPending ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="h-80 animate-pulse rounded-3xl bg-t-soft" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-t-border bg-t-surface px-6 py-16 text-center">
              <p className="text-lg font-semibold text-t-ink">
                {items.length ? "No tenders match" : "No published tenders yet"}
              </p>
              <p className="mt-1 text-sm text-t-muted">
                {items.length
                  ? "Try a different search or category."
                  : "New tenders will appear here."}
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((item) => (
                <TenderCard key={item.id} item={item} />
              ))}
            </div>
          )}
          {tenders.hasNextPage && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => void tenders.fetchNextPage()}
                disabled={tenders.isFetchingNextPage}
                className="rounded-full border border-t-border bg-t-surface px-6 py-3 text-sm font-semibold text-t-ink transition-colors hover:border-t-primary hover:text-t-primary disabled:cursor-wait disabled:opacity-60"
              >
                {tenders.isFetchingNextPage ? "Loading tenders…" : "Load more tenders"}
              </button>
            </div>
          )}
        </div>
      </main>
    </MarketplaceShell>
  );
}

function TenderCard({ item }: { item: NewsItem }) {
  return (
    <Link
      to="/tenders/$tenderId"
      params={{ tenderId: item.id }}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-t-border bg-t-surface transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--ank-elev-hover)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-t-soft to-t-bg">
        {item.imageUrl && (
          <img
            src={item.imageUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        )}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-t-ink shadow-sm">
          <FileText className="h-3.5 w-3.5 text-t-primary" aria-hidden />
          Tender
        </span>
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-t-primary">
          {item.category}
        </p>
        <h2 className="mt-2 line-clamp-2 font-display text-lg font-bold leading-snug text-t-ink">
          {item.title}
        </h2>
        <p className="mt-2 line-clamp-3 text-sm text-t-muted">{item.summary}</p>
        <p className="mt-3 truncate text-sm text-t-muted">{item.source}</p>
        <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-t-ink">
          <Clock3 className="h-4 w-4 text-t-primary" aria-hidden />
          {formatNewsDate(item.publishedAt)}
        </span>
      </div>
    </Link>
  );
}
