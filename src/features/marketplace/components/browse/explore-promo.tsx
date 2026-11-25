import { openPostListing } from "@/features/marketplace/stores/post-listing-modal-store";
import { Link } from "@tanstack/react-router";
import { Coffee, Sprout, Wheat } from "lucide-react";

const COPY = {
  sell: {
    kicker: "Sell faster",
    title: "Reach verified buyers across Ethiopia with one listing",
    cta: "Post a sell offer",
    intent: "sell",
  },
  buy: {
    kicker: "Source with confidence",
    title: "Tell suppliers what you need and let offers come to you",
    cta: "Post a buy request",
    intent: "buy",
  },
} as const;

/** One calm promotional banner at the top of the results column. */
export function ExplorePromo({ mode = "sell" }: { mode?: "buy" | "sell" }) {
  const copy = COPY[mode];
  return (
    <section
      aria-labelledby="explore-promo-title"
      className="relative overflow-hidden rounded-2xl bg-t-deep px-6 py-7 text-white sm:px-8 sm:py-9"
    >
      <div className="relative z-10 max-w-xl">
        <p className="text-sm font-medium text-white/80">{copy.kicker}</p>
        <h2
          id="explore-promo-title"
          className="mt-2 font-display text-2xl font-semibold leading-tight sm:text-[28px]"
        >
          {copy.title}
        </h2>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => openPostListing(copy.intent)}
          className="mt-5 inline-flex min-h-10 items-center rounded-full bg-white px-5 text-sm font-semibold text-t-deep transition-colors hover:bg-white/90"
        >
          {copy.cta}
        </button>
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-4 top-1/2 hidden -translate-y-1/2 gap-3 opacity-90 md:flex"
      >
        {[Coffee, Wheat, Sprout].map((Icon, index) => (
          <span
            key={index}
            className="grid h-20 w-20 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15"
            style={{ transform: `translateY(${(index - 1) * 18}px)` }}
          >
            <Icon className="h-9 w-9 text-white/85" strokeWidth={1.4} />
          </span>
        ))}
      </div>
    </section>
  );
}
