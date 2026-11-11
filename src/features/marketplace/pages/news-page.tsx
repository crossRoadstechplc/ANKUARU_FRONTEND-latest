import { getRouteApi } from "@tanstack/react-router";
import { useInfiniteQuery } from "@tanstack/react-query";

import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { NewsFeed } from "@/features/marketplace/components/news-feed";
import { CONTENT_PAGE_SIZE, fetchPublicNewsPage } from "@/features/admin/api/content.api";
import { queryKeys } from "@/shared/api/query-keys";

const route = getRouteApi("/news");

export function NewsPage() {
  const { category } = route.useSearch();
  const navigate = route.useNavigate();
  const news = useInfiniteQuery({
    queryKey: queryKeys.content.newsPages,
    queryFn: ({ pageParam }) => fetchPublicNewsPage(CONTENT_PAGE_SIZE, pageParam ?? undefined),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
  const items = news.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <MarketplaceShell width="narrow">
      <main id="main-content">
        <NewsFeed
          items={items}
          loading={news.isPending}
          loadError={news.error instanceof Error ? news.error.message : null}
          hasMore={news.hasNextPage}
          loadingMore={news.isFetchingNextPage}
          onLoadMore={() => void news.fetchNextPage()}
          category={category ?? "All"}
          onCategoryChange={(next) => {
            void navigate({
              search: next === "All" ? {} : { category: next },
              hash: "",
              resetScroll: false,
            });
          }}
        />
      </main>
    </MarketplaceShell>
  );
}
