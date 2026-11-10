import { scrollToSection } from "@/shared/lib/format";

export function FinalCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6" aria-labelledby="cta-heading">
      <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-t-primary p-8 text-t-surface sm:p-10 md:flex-row md:items-center">
        <div>
          <h2 id="cta-heading" className="font-display text-3xl font-bold sm:text-4xl">
            Connect to the Future of Coffee Trade.
          </h2>
          <p className="mt-2 max-w-xl text-t-surface/75">
            Explore demonstration lots and supplier profiles, or join as a supplier when the live
            marketplace opens.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => scrollToSection("explore-coffee")}
            className="ank-btn rounded-xl bg-t-cta px-6 py-3.5 font-bold text-t-surface"
          >
            Explore Marketplace
          </button>
          <button
            type="button"
            className="ank-btn rounded-xl border-2 border-t-surface/70 px-6 py-3 font-bold text-t-surface"
          >
            Join as a Supplier
          </button>
        </div>
      </div>
    </section>
  );
}
