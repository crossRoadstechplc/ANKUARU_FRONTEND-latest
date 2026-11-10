import { Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";

import { MarketplaceSearch } from "@/features/marketplace/components/marketplace-search";

type HeroProps = {
  onSearch?: (query: string) => void;
};

export function Hero({ onSearch }: HeroProps) {
  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-t-border bg-t-bg"
      aria-labelledby="hero-heading"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 80% 50% at 50% -20%, color-mix(in srgb, var(--t-primary) 18%, transparent), transparent)",
        }}
      />

      <div className="relative mx-auto max-w-3xl px-4 pb-14 pt-10 sm:px-6 sm:pb-20 sm:pt-16">
        <p className="text-center font-display text-3xl font-bold tracking-tight text-t-primary sm:text-4xl">
          ANKUARU
        </p>
        <h1
          id="hero-heading"
          className="mt-5 text-center font-display text-2xl font-semibold leading-tight tracking-tight text-t-ink sm:text-3xl md:text-[2.125rem]"
        >
          Find verified commodity buyers and sellers.
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-base leading-relaxed text-t-muted sm:text-lg">
          Search structured buy requests and sell offers across coffee and other Ethiopian
          commodities.
        </p>

        <div className="mt-8">
          <MarketplaceSearch size="hero" {...(onSearch ? { onSearch } : {})} />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Link
            to="/explore/offers"
            search={{ intent: "buy" }}
            className="ank-btn flex min-h-14 items-center justify-center rounded-2xl border-2 border-t-primary bg-t-surface px-5 text-base font-semibold text-t-primary"
          >
            I want to BUY
          </Link>
          <Link
            to="/explore/offers"
            search={{ intent: "sell" }}
            className="ank-btn flex min-h-14 items-center justify-center rounded-2xl bg-t-cta px-5 text-base font-semibold text-white"
          >
            I want to SELL
          </Link>
        </div>

        <div className="mt-5 flex justify-center">
          <Link
            to="/explore/offers"
            className="ank-btn inline-flex min-h-11 items-center justify-center rounded-xl bg-t-primary px-5 text-sm font-semibold text-t-surface"
          >
            Browse Market
          </Link>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center text-xs font-medium text-t-muted sm:text-sm">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-t-primary" aria-hidden />
            Verified suppliers
          </span>
          <span aria-hidden>·</span>
          <span>Transparent listings</span>
          <span aria-hidden>·</span>
          <span>Secure inquiries</span>
        </div>
      </div>
    </section>
  );
}
