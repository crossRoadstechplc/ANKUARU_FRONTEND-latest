import { Link } from "@tanstack/react-router";
import { Check, LockKeyhole, ShoppingBasket, Store, type LucideIcon } from "lucide-react";

import { MarketplaceSearch } from "./marketplace-search";
import {
  discoveryIntent,
  searchPlaceholder,
  type MarketplaceMode,
} from "@/features/marketplace/lib/marketplace-mode";
import { cn } from "@/shared/lib/utils";

const choices: { id: MarketplaceMode; label: string; hint: string; icon: LucideIcon }[] = [
  {
    id: "buy",
    label: "I want to buy",
    hint: "See sell offers from suppliers",
    icon: ShoppingBasket,
  },
  {
    id: "sell",
    label: "I want to sell",
    hint: "See what buyers are asking for",
    icon: Store,
  },
];

const popular = [
  { label: "Coffee", search: { category: "coffee" as const } },
  { label: "Sesame", search: { category: "oil-seeds" as const } },
  { label: "Pulses", search: { category: "pulses-legumes" as const } },
  { label: "Spices", search: { category: "spices-herbs" as const } },
  { label: "Grains", search: { category: "grains-cereals" as const } },
];

type HomeSearchProps = {
  /** Undefined until the visitor picks a side. */
  mode?: MarketplaceMode | undefined;
  onModeChange: (mode: MarketplaceMode) => void;
  /** Signed-out visitors are sent to sign in when they pick a side. */
  signedIn?: boolean;
};

export function HomeSearch({ mode, onModeChange, signedIn = true }: HomeSearchProps) {
  const filters = mode ? { intent: discoveryIntent(mode) } : {};

  return (
    <section
      id="opportunity-search"
      className="relative z-30 mx-auto -mt-16 max-w-4xl scroll-mt-20 px-4 pb-6 text-t-ink sm:px-6"
      aria-labelledby="start-heading"
    >
      <div className="rounded-2xl border border-t-border/90 bg-t-surface p-4 shadow-[0_18px_42px_-22px_rgba(22,90,55,.35)] sm:p-6">
        <h2
          id="start-heading"
          className="font-display text-xl font-bold tracking-tight sm:text-2xl"
        >
          What would you like to do?
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {choices.map(({ id, label, hint, icon: Icon }) => {
            const selected = id === mode;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => onModeChange(id)}
                className={cn(
                  "ank-btn group relative flex min-h-20 items-center gap-4 rounded-xl border-2 p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary",
                  selected
                    ? "border-t-primary bg-t-soft"
                    : "border-t-border bg-t-surface hover:border-t-primary/50 hover:bg-t-soft/40",
                )}
              >
                <span
                  className={cn(
                    "grid h-12 w-12 shrink-0 place-items-center rounded-full",
                    selected ? "bg-t-primary text-white" : "bg-t-primary/10 text-t-primary",
                  )}
                >
                  <Icon className="h-6 w-6" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-lg font-bold leading-tight">{label}</span>
                  <span className="mt-0.5 block text-sm text-t-muted">{hint}</span>
                </span>
                {selected && (
                  <Check className="absolute right-4 top-4 h-5 w-5 text-t-primary" aria-hidden />
                )}
              </button>
            );
          })}
        </div>

        {/* Search appears once the visitor has picked a side, already scoped to it. */}
        {mode && (
          <div
            key={mode}
            className="mt-5 animate-in fade-in slide-in-from-top-1 duration-300 motion-reduce:animate-none"
          >
            <MarketplaceSearch
              size="hero"
              variant="discovery"
              placeholder={searchPlaceholder(mode)}
              filters={filters}
            />
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="mr-1 font-medium text-t-muted">Popular:</span>
              {popular.map((item) => (
                <Link
                  key={item.label}
                  to="/explore/offers"
                  search={{ ...item.search, ...filters }}
                  className="ank-btn inline-flex min-h-9 items-center rounded-full border border-t-border bg-t-surface px-3.5 font-medium text-t-ink/80 hover:border-t-primary/30 hover:text-t-primary"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}

        {!signedIn && (
          <p className="mt-4 flex items-center gap-2 text-sm text-t-muted">
            <LockKeyhole className="h-4 w-4 shrink-0 text-t-primary" aria-hidden />
            You'll be asked to sign in first. The demo account takes one click.
          </p>
        )}
        {signedIn && !mode && (
          <p className="mt-4 text-sm text-t-muted">
            Not sure yet?{" "}
            <Link
              to="/explore/offers"
              search={{ intent: "all" }}
              className="font-semibold text-t-primary hover:underline"
            >
              Browse all listings →
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
