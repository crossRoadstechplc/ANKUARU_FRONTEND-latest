import { getRouteApi, Link, useNavigate } from "@tanstack/react-router";
import { Lock } from "lucide-react";

import { useSession } from "@/features/auth/hooks/use-session";
import { useLanguage } from "@/shared/i18n/use-language";

import { SiteFooter } from "@/shared/components/layout/site-footer";
import { SiteHeader } from "@/shared/components/layout/site-header";
import { HomeNewsStrip } from "@/features/marketplace/components/simple-home/home-news-strip";
import { HomeTendersEvents } from "@/features/marketplace/components/simple-home/home-tenders-events";
import { LatestOffers } from "@/features/marketplace/components/simple-home/latest-offers";
import { MarketBrowser } from "@/features/marketplace/components/simple-home/market-browser";
import { ShowcaseHero } from "@/features/marketplace/components/simple-home/showcase-hero";
import { fetchPublicNews, HOME_CONTENT_LIMIT } from "@/features/admin/api/content.api";
import { queryKeys } from "@/shared/api/query-keys";
import { useQuery } from "@tanstack/react-query";
import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";
import { type MarketplaceMode } from "@/features/marketplace/lib/marketplace-mode";

const route = getRouteApi("/");

/**
 * The news is public; the marketplace itself is available to signed-in traders.
 */
export function HomePage() {
  const { mode = "buy" } = route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const session = useSession().status;
  const { posts, isPending, error: marketPostsError } = useMarketPosts({ live: true });
  const news = useQuery({
    queryKey: queryKeys.content.newsPreview(HOME_CONTENT_LIMIT),
    queryFn: () => fetchPublicNews(HOME_CONTENT_LIMIT),
  });

  const onModeChange = (next: MarketplaceMode) =>
    void navigate({ search: { mode: next }, replace: true, resetScroll: false });

  // overflow-x-clip: nothing may push the page sideways on phones (and sticky still works).
  return (
    <div className="theme-digital min-h-dvh overflow-x-clip bg-t-bg font-sans text-t-ink antialiased">
      <SiteHeader onDark />
      <main id="main-content">
        <ShowcaseHero news={news.data ?? []} isPending={news.isPending} />
        {session === "signed-in" ? (
          <>
            <MarketBrowser
              mode={mode}
              onModeChange={onModeChange}
              posts={posts}
              isPending={isPending}
              error={marketPostsError}
            />
            <LatestOffers posts={posts} isPending={isPending} />
          </>
        ) : session === "signed-out" ? (
          <SignInInvite />
        ) : (
          <div className="mx-auto mt-14 h-64 max-w-6xl animate-pulse rounded-3xl bg-t-soft" />
        )}

        <HomeTendersEvents />
        <HomeNewsStrip />
        <div className="h-14 sm:h-20" />
      </main>
      <SiteFooter />
    </div>
  );
}

/** The market is reserved for signed-in traders; public news remains visible above and below. */
function SignInInvite() {
  const { t } = useLanguage();
  return (
    <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-5" aria-labelledby="market-invite">
      <div className="rounded-3xl border border-t-border bg-t-surface px-6 py-12 text-center shadow-[var(--ank-elev)] sm:px-12">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-t-soft text-t-primary">
          <Lock className="h-6 w-6" aria-hidden />
        </span>
        <h2
          id="market-invite"
          className="mt-5 font-display text-3xl font-bold text-t-ink md:text-4xl"
        >
          {t("invite.heading")}
        </h2>
        <p className="mx-auto mt-3 max-w-md text-t-muted">{t("invite.text")}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            to="/login"
            search={{ next: "/explore/offers" }}
            className="rounded-full bg-t-cta px-8 py-3 font-semibold text-white shadow-lg transition-transform hover:scale-105"
          >
            {t("invite.button")}
          </Link>
        </div>
      </div>
    </section>
  );
}
