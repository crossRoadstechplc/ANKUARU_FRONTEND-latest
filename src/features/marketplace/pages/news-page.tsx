import { getRouteApi } from "@tanstack/react-router";

import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";
import { NewsFeed } from "@/features/marketplace/components/news-feed";
import { fetchPublicNews } from "@/features/admin/api/content.api";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/shared/api/query-keys";

const route = getRouteApi("/news");

export function NewsPage() {
  const { category } = route.useSearch();
  const navigate = route.useNavigate();
  const news = useQuery({ queryKey: queryKeys.content.news, queryFn: fetchPublicNews });

  return (
    <MarketplaceShell width="narrow">
      <main id="main-content">
        <NewsFeed
          items={news.data ?? []}
          loading={news.isPending}
          loadError={news.error instanceof Error ? news.error.message : null}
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
