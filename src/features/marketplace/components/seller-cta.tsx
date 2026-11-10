import { ArrowRight } from "lucide-react";

import { PostAuthLink } from "@/features/marketplace/components/post-auth-link";
import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";
import { discoveryIntent, type MarketplaceMode } from "@/features/marketplace/lib/marketplace-mode";

const copy: Record<MarketplaceMode, { title: string; body: string; action: string }> = {
  buy: {
    title: "Can't find what you need?",
    body: "Post a buy request and sellers will contact you with offers.",
    action: "Post a buy request",
  },
  sell: {
    title: "Ready to sell?",
    body: "Post your offer for free and let buyers come to you.",
    action: "Post a sell offer",
  },
};

/** One clear next step for the visitor's side of the market. */
export function SellerCta({ mode }: { mode: MarketplaceMode }) {
  // With no listings, the empty-market panel above already leads with this action.
  const { posts } = useMarketPosts();
  const hasListings = posts.some(
    (post) =>
      post.intent === discoveryIntent(mode) && ["Active", "Closing Soon"].includes(post.status),
  );
  if (!hasListings) return null;
  const text = copy[mode];

  return (
    <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-14">
      <div className="relative overflow-hidden rounded-[1.25rem] bg-t-deep px-6 py-7 text-white sm:flex sm:items-center sm:justify-between sm:gap-8 sm:px-8">
        <div className="absolute inset-0 ank-banner-scrim" aria-hidden />
        <div className="relative">
          <h2 className="font-display text-2xl font-semibold tracking-tight">{text.title}</h2>
          <p className="mt-1 text-base text-white/85">{text.body}</p>
        </div>
        <PostAuthLink
          intent={mode}
          className="ank-btn relative mt-5 inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-t-cta px-6 text-base font-bold text-white shadow-sm sm:mt-0"
        >
          {text.action}
          <ArrowRight className="ank-arrow h-4 w-4" strokeWidth={2.5} aria-hidden />
        </PostAuthLink>
      </div>
    </section>
  );
}
