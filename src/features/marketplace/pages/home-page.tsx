import { SiteFooter } from "@/shared/components/layout/site-footer";
import { SiteHeader } from "@/shared/components/layout/site-header";
import { HomeBankForex } from "@/features/marketplace/components/simple-home/home-bank-forex";
import {
  HomeNews,
  HomeTendersEvents,
} from "@/features/marketplace/components/simple-home/home-tenders-events";
import { MarketBrowser } from "@/features/marketplace/components/simple-home/market-browser";
import { ShowcaseHero } from "@/features/marketplace/components/simple-home/showcase-hero";
import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";

/**
 * The hero introduces ANKUARU, then the newest listings and the public sections.
 */
export function HomePage() {
  const { posts, isPending } = useMarketPosts({ live: true });

  // overflow-x-clip: nothing may push the page sideways on phones (and sticky still works).
  return (
    <div className="theme-digital min-h-dvh overflow-x-clip bg-t-bg font-sans text-t-ink antialiased">
      <SiteHeader onDark />
      <main id="main-content">
        <ShowcaseHero />
        {/* "Explore the market": the newest listings, for everyone; prices show once signed in. */}
        <MarketBrowser posts={posts} isPending={isPending} />
        <HomeNews />
        <HomeTendersEvents />
        {/* Each bank's USD/ETB rate as carousel cards, at the bottom of the page. */}
        <HomeBankForex />
        <div className="h-14 sm:h-20" />
      </main>
      <SiteFooter />
    </div>
  );
}
