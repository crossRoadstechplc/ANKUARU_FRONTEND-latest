import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { MarketplaceSearch } from "./marketplace-search";

export function MarketplaceWelcome() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="grid overflow-hidden rounded-3xl border border-t-border bg-t-surface lg:grid-cols-[1.4fr_1fr]">
        <div className="p-6 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-widest text-t-primary">
            Ethiopian commodities
          </p>
          <h1 className="mt-4 max-w-xl font-display text-4xl font-semibold leading-tight tracking-tight text-t-ink sm:text-5xl">
            Find your next trade.
          </h1>
          <p className="mt-3 max-w-lg text-base text-t-muted">
            Browse buy requests and sell offers.
          </p>
          <div className="mt-6">
            <MarketplaceSearch
              size="hero"
              variant="discovery"
              placeholder="Search coffee, origins, or grades"
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2" aria-label="Popular searches">
            {["Yirgacheffe", "Guji", "Sesame"].map((q) => (
              <Link
                key={q}
                to="/explore/offers"
                search={{ q }}
                className="ank-btn rounded-full border border-t-border px-4 py-2 text-sm text-t-primary"
              >
                {q}
                <ArrowRight className="ml-2 inline h-3 w-3" aria-hidden />
              </Link>
            ))}
          </div>
          <p className="mt-5 text-xs text-t-muted">Demo listings · No live trades or payments</p>
        </div>
        <div className="relative hidden min-h-80 lg:block">
          <img
            src="/hero/coffee.jpg"
            alt="Ethiopian coffee beans"
            className="absolute inset-0 h-full w-full object-cover"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 to-transparent" />
          <p className="absolute bottom-8 left-8 right-8 font-display text-2xl text-white">
            Coffee first.
          </p>
        </div>
      </div>
    </section>
  );
}
