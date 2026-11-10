import { useMemo } from "react";

import { Reveal } from "@/shared/components/reveal";
import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";

export function MarketStats() {
  const { posts } = useMarketPosts();
  const stats = useMemo(() => {
    const active = posts.filter(
      (post) => post.status === "Active" || post.status === "Closing Soon",
    );
    return {
      lots: active.filter((post) => post.intent === "sell").length,
      rfqs: active.filter((post) => post.intent === "buy").length,
      verified: active.filter((post) => post.verifiedSupplier).length,
    };
  }, [posts]);

  return (
    <section
      className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-12"
      aria-labelledby="market-stats-heading"
    >
      <Reveal>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-t-muted">
          Market pulse
        </p>
        <h2
          id="market-stats-heading"
          className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          Live board snapshot
        </h2>
        <p className="mt-1.5 max-w-xl text-sm text-t-muted">
          Counts from the current offer and RFQ board.
        </p>
      </Reveal>
      <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: "Active lots", value: stats.lots },
          { label: "Open RFQs", value: stats.rfqs },
          { label: "Verified counterparties", value: stats.verified },
        ].map((item) => (
          <div key={item.label} className="ank-surface rounded-2xl p-5">
            <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-t-muted">
              {item.label}
            </dt>
            <dd className="mt-1 font-display text-3xl font-semibold tabular-nums text-t-ink">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
