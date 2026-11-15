import { useSession } from "@/features/auth/hooks/use-session";

import { SiteFooter } from "@/shared/components/layout/site-footer";
import { SiteHeader } from "@/shared/components/layout/site-header";
import { HomeTendersEvents } from "@/features/marketplace/components/simple-home/home-tenders-events";
import { HomeBankForex } from "@/features/marketplace/components/simple-home/home-bank-forex";
import { MarketBrowser } from "@/features/marketplace/components/simple-home/market-browser";
import { ShowcaseHero } from "@/features/marketplace/components/simple-home/showcase-hero";
import { fetchPublicNews } from "@/features/admin/api/content.api";
import { queryKeys } from "@/shared/api/query-keys";
import { useQuery } from "@tanstack/react-query";
import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";

/** The hero cycles through up to this many of the newest stories. */
const HERO_NEWS_LIMIT = 10;

/**
 * The news is public; the marketplace itself is available to signed-in traders.
 */
export function HomePage() {
  const session = useSession().status;
  const { posts, isPending } = useMarketPosts({ live: true });
  const news = useQuery({
    queryKey: queryKeys.content.newsPreview(HERO_NEWS_LIMIT),
    queryFn: () => fetchPublicNews(HERO_NEWS_LIMIT),
    // The hero leads with the newest stories; pick up newly synced ones without a reload.
    refetchInterval: 5 * 60_000,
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
        <HomeBankForex />
        <div className="h-14 sm:h-20" />
      </main>
      <SiteFooter />
    </div>
  );
}
