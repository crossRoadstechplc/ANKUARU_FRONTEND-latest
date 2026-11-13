import { useSession } from "@/features/auth/hooks/use-session";

import { SiteFooter } from "@/shared/components/layout/site-footer";
import { SiteHeader } from "@/shared/components/layout/site-header";
import { HomeTendersEvents } from "@/features/marketplace/components/simple-home/home-tenders-events";
import { MarketBrowser } from "@/features/marketplace/components/simple-home/market-browser";
import { ShowcaseHero } from "@/features/marketplace/components/simple-home/showcase-hero";
import { fetchPublicNews, HOME_CONTENT_LIMIT } from "@/features/admin/api/content.api";
import { queryKeys } from "@/shared/api/query-keys";
import { useQuery } from "@tanstack/react-query";
import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";

/**
 * The news is public; the marketplace itself is available to signed-in traders.
 */
export function HomePage() {
  const session = useSession().status;
  const { posts, isPending } = useMarketPosts({ live: true });
  const news = useQuery({
    queryKey: queryKeys.content.newsPreview(HOME_CONTENT_LIMIT),
    queryFn: () => fetchPublicNews(HOME_CONTENT_LIMIT),
  });

  // overflow-x-clip: nothing may push the page sideways on phones (and sticky still works).
  return (
    <div className="theme-digital min-h-dvh overflow-x-clip bg-t-bg font-sans text-t-ink antialiased">
      <SiteHeader onDark />
      <main id="main-content">
        <ShowcaseHero news={news.data ?? []} isPending={news.isPending} />
        {/* The marketplace is for signed-in traders; visitors see only the public sections. */}
        {session === "signed-in" && <MarketBrowser posts={posts} isPending={isPending} />}

        <HomeTendersEvents />
        <div className="h-14 sm:h-20" />
      </main>
      <SiteFooter />
    </div>
  );
}
