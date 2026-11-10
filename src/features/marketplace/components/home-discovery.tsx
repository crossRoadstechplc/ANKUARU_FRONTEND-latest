import { Link } from "@tanstack/react-router";

import { Reveal } from "@/shared/components/reveal";
import { CategoryGlyph } from "@/features/marketplace/components/category-icon";
import { MarketplaceSearch } from "@/features/marketplace/components/marketplace-search";
import type { CategoryId } from "@/features/marketplace/types/commodity";

const chips: {
  id: string;
  label: string;
  category?: CategoryId;
  q?: string;
}[] = [
  { id: "all", label: "All commodities" },
  { id: "coffee", label: "Coffee", category: "coffee" },
  {
    id: "sesame",
    label: "Sesame",
    category: "oil-seeds",
    q: "sesame",
  },
  {
    id: "cocoa",
    label: "Cocoa",
    category: "spices-herbs",
    q: "cocoa",
  },
  {
    id: "beans",
    label: "Beans",
    category: "pulses-legumes",
    q: "beans",
  },
  {
    id: "spices",
    label: "Spices",
    category: "spices-herbs",
  },
];

export function HomeDiscovery() {
  return (
    <section
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12"
      aria-labelledby="discovery-heading"
    >
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2
            id="discovery-heading"
            className="font-display text-2xl font-semibold tracking-tight text-t-ink sm:text-3xl"
          >
            What are you looking for?
          </h2>
          <Link
            to="/explore/offers"
            className="ank-btn text-sm font-semibold text-t-primary hover:underline"
          >
            View all →
          </Link>
        </div>
      </Reveal>

      <Reveal delay={1} className="mt-5">
        <MarketplaceSearch
          size="hero"
          variant="discovery"
          placeholder="Search commodities, origins, or grades"
        />
      </Reveal>

      <div className="mt-4 flex gap-2.5 overflow-x-auto pb-1 ank-rail">
        {chips.map((chip, i) => {
          const active = chip.id === "all";
          return (
            <Reveal key={chip.id} delay={i} className="shrink-0">
              <Link
                to="/explore/offers"
                search={
                  chip.category
                    ? {
                        category: chip.category,
                        ...(chip.q ? { q: chip.q } : {}),
                      }
                    : {}
                }
                className={
                  active
                    ? "ank-chip ank-btn inline-flex h-11 items-center gap-2 rounded-full bg-t-cta px-4 text-sm font-semibold text-white shadow-sm"
                    : "ank-chip ank-btn inline-flex h-11 items-center gap-2 rounded-full border border-t-border bg-t-surface px-4 text-sm font-semibold text-t-ink/80 hover:border-t-primary/30 hover:text-t-ink"
                }
              >
                <CategoryGlyph id={chip.category ?? "all"} tinted={!active} className="text-base" />
                {chip.label}
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
