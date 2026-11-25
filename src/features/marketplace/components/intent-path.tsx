import { openPostListing } from "@/features/marketplace/stores/post-listing-modal-store";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ClipboardList, PackageSearch, Plus } from "lucide-react";

export function IntentPath() {
  return (
    <section
      className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-12"
      aria-labelledby="start-here-heading"
    >
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-t-cta">Start here</p>
          <h2
            id="start-here-heading"
            className="mt-1 font-display text-2xl font-semibold tracking-tight"
          >
            What would you like to do?
          </h2>
        </div>
        <span className="hidden text-sm text-t-muted sm:block">Choose a path to get moving</span>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Link
          to="/explore/offers"
          search={{ intent: "sell" }}
          className="ank-surface group flex items-start gap-4 rounded-2xl p-5 transition-transform duration-200 hover:-translate-y-0.5"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-t-primary/10 text-t-primary">
            <PackageSearch className="h-5 w-5" aria-hidden />
          </span>
          <span>
            <span className="block font-display text-lg font-semibold text-t-ink">
              Source supply
            </span>
            <span className="mt-1 block text-sm leading-relaxed text-t-muted">
              Browse sell offers from exporters, cooperatives, and aggregators.
            </span>
          </span>
          <ArrowUpRight
            className="ml-auto h-4 w-4 shrink-0 text-t-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden
          />
        </Link>
        <Link
          to="/explore/offers"
          search={{ intent: "buy" }}
          className="ank-surface group flex items-start gap-4 rounded-2xl p-5 transition-transform duration-200 hover:-translate-y-0.5"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-t-cta/12 text-t-cta">
            <ClipboardList className="h-5 w-5" aria-hidden />
          </span>
          <span>
            <span className="block font-display text-lg font-semibold text-t-ink">Find demand</span>
            <span className="mt-1 block text-sm leading-relaxed text-t-muted">
              Review buy requests and RFQs from importers and processors.
            </span>
          </span>
          <ArrowUpRight
            className="ml-auto h-4 w-4 shrink-0 text-t-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden
          />
        </Link>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => openPostListing()}
          className="ank-surface group flex items-start gap-4 rounded-2xl p-5 text-left transition-transform duration-200 hover:-translate-y-0.5"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-t-primary text-white">
            <Plus className="h-5 w-5" aria-hidden />
          </span>
          <span>
            <span className="block font-display text-lg font-semibold text-t-ink">
              Post a listing
            </span>
            <span className="mt-1 block text-sm leading-relaxed text-t-muted">
              Put your supply or buying requirement in front of the market.
            </span>
          </span>
          <ArrowUpRight
            className="ml-auto h-4 w-4 shrink-0 text-t-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden
          />
        </button>
      </div>
    </section>
  );
}
