import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, MapPin, Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { CATEGORIES } from "@/features/marketplace/data/commodity-taxonomy";
import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";
import { categoryLabel, regionLabel } from "@/features/marketplace/lib/commodity-labels";
import { matchesSearch } from "@/features/marketplace/lib/market-post-filters";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { Dialog, DialogContent, DialogTitle } from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";
import { CategoryGlyph } from "@/features/marketplace/components/category-icon";

const MAX_RESULTS = 6;

function haystack(post: MarketPost) {
  return [
    post.productName,
    post.productNameAm ?? "",
    categoryLabel(post.categoryId),
    post.region ? regionLabel(post.region) : "",
    post.displayName,
  ].join(" ");
}

/**
 * Site-wide listing search in a pop-up: results appear as you type, a click opens the
 * listing, and Enter (or "See all") shows every match on the explore page.
 */
export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { posts, isPending } = useMarketPosts();
  const term = query.trim();

  const results = useMemo(() => {
    if (!term) return [];
    return posts
      .filter(
        (p) =>
          (p.status === "Active" || p.status === "Closing Soon") &&
          matchesSearch(haystack(p), term),
      )
      .slice(0, MAX_RESULTS + 1);
  }, [posts, term]);

  // Only offer categories that have listings.
  const categories = useMemo(() => {
    const present = new Set(posts.map((p) => p.categoryId));
    return CATEGORIES.filter((c) => present.has(c.id));
  }, [posts]);

  const close = () => {
    onOpenChange(false);
    setQuery("");
  };
  const seeAll = () => {
    if (!term) return;
    close();
    void navigate({ to: "/explore/offers", search: { q: term } });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="theme-digital top-[10%] w-[calc(100%-2rem)] max-w-xl translate-y-0 gap-0 overflow-hidden rounded-3xl border-t-border bg-t-surface p-0 text-t-ink [&>button:last-child]:hidden">
        <DialogTitle className="sr-only">Search the market</DialogTitle>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            seeAll();
          }}
          className="relative border-b border-t-border"
        >
          <Search
            className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-t-muted"
            aria-hidden
          />
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search coffee, sesame, Guji, a trader…"
            aria-label="Search listings"
            className="h-16 w-full bg-transparent pl-14 pr-14 text-lg outline-none placeholder:text-t-muted [&::-webkit-search-cancel-button]:appearance-none"
          />
          <button
            type="button"
            aria-label="Close search"
            onClick={close}
            className="absolute right-4 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-t-muted hover:bg-t-soft hover:text-t-ink"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </form>

        <div className="max-h-[60dvh] overflow-y-auto p-3">
          {!term ? (
            <div className="p-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">
                Browse by category
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {categories.map((c) => (
                  <Link
                    key={c.id}
                    to="/explore/offers"
                    search={{ category: c.id }}
                    onClick={close}
                    className="inline-flex items-center gap-2 rounded-full border border-t-border px-3 py-1.5 text-sm hover:border-t-primary hover:bg-t-soft"
                  >
                    <CategoryGlyph id={c.id} tinted className="text-base" />
                    {c.name}
                  </Link>
                ))}
                {categories.length === 0 && !isPending && (
                  <p className="text-sm text-t-muted">No listings yet.</p>
                )}
              </div>
            </div>
          ) : results.length === 0 ? (
            <p className="px-3 py-10 text-center text-sm text-t-muted">
              {isPending ? "Searching…" : `No listings match “${term}”. Try another word.`}
            </p>
          ) : (
            <>
              <ul role="list" className="space-y-1">
                {results.slice(0, MAX_RESULTS).map((post) => (
                  <li key={post.id}>
                    <Link
                      to="/explore/offers/$postId"
                      params={{ postId: post.id }}
                      onClick={close}
                      className="group flex items-center gap-3 rounded-2xl p-2.5 transition-colors hover:bg-t-soft focus-visible:bg-t-soft focus-visible:outline-none"
                    >
                      <Thumb post={post} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-t-ink">
                          {post.productName}
                        </span>
                        <span className="flex items-center gap-1 truncate text-xs text-t-muted">
                          <MapPin className="h-3 w-3 shrink-0" aria-hidden />
                          {post.region ? regionLabel(post.region) : "Ethiopia"} · {post.displayName}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
                          post.intent === "sell"
                            ? "bg-t-primary/10 text-t-primary"
                            : "bg-t-cta/10 text-t-cta",
                        )}
                      >
                        {post.intent === "sell" ? "For sale" : "Wanted"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={seeAll}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-t-primary px-4 py-3 text-sm font-semibold text-white hover:bg-t-primary/90"
              >
                See all results for “{term}”
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </>
          )}
        </div>
        <p className="hidden border-t border-t-border px-5 py-2.5 text-xs text-t-muted sm:block">
          Press <kbd className="rounded border border-t-border px-1">Enter</kbd> to see all results
          · <kbd className="rounded border border-t-border px-1">Esc</kbd> to close
        </p>
      </DialogContent>
    </Dialog>
  );
}

function Thumb({ post }: { post: MarketPost }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-t-soft text-xl">
      {post.imageUrl && !failed ? (
        <img
          src={post.imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <CategoryGlyph id={post.categoryId} tinted />
      )}
    </span>
  );
}
