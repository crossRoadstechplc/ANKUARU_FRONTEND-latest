import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock3, Gavel, History, ShieldCheck } from "lucide-react";

import { plannedAuctionFeatures } from "@/features/marketplace/data/marketplace-channels";

const icons = { timed: Clock3, reserve: ShieldCheck, history: History };

export function HomeAuctions() {
  return (
    <section
      id="auctions"
      aria-labelledby="auctions-heading"
      className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-12 sm:px-6 sm:pb-16"
    >
      <div className="relative overflow-hidden rounded-3xl bg-t-deep p-6 text-white sm:p-9 lg:p-12">
        <div
          className="pointer-events-none absolute -right-16 -top-20 h-80 w-80 rounded-full border border-white/10"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-4 -top-8 h-56 w-56 rounded-full border border-white/10"
          aria-hidden
        />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-300/30 bg-orange-300/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-orange-200">
              <Gavel className="h-3.5 w-3.5" aria-hidden /> Coming soon
            </span>
            <h2
              id="auctions-heading"
              className="mt-5 font-display text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              The auction marketplace
            </h2>
            <p className="mt-3 text-sm text-slate-300">Bidding is not available yet.</p>
          </div>
          <span className="hidden h-20 w-20 items-center justify-center rounded-3xl border border-white/15 bg-white/5 sm:flex">
            <Gavel className="h-9 w-9 text-orange-300" strokeWidth={1.5} aria-hidden />
          </span>
        </div>
        <div className="relative mt-8 grid gap-3 md:grid-cols-3">
          {plannedAuctionFeatures.map((feature) => {
            const Icon = icons[feature.id];
            return (
              <div key={feature.id} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <div className="flex items-center justify-between gap-3">
                  <Icon className="h-5 w-5 text-orange-200" aria-hidden />
                  <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    Planned
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold">{feature.label}</h3>
                <p className="mt-1 text-xs text-slate-300">{feature.detail}</p>
              </div>
            );
          })}
        </div>
        <Link
          to="/explore/offers"
          search={{ intent: "sell" }}
          className="relative mt-7 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-orange-200 hover:text-white"
        >
          Explore sell offers <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
