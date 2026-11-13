import { Link } from "@tanstack/react-router";
import { PackageSearch, Store } from "lucide-react";
import { useMemo } from "react";

import type { MarketPost, PostIntent } from "@/features/marketplace/types/commodity";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

/** The listings a visitor sees for each choice: buyers browse sell offers, sellers browse buy requests. */
const DOORS = [
  {
    intent: "sell",
    labelKey: "market.iWantToBuy",
    hint: "See what sellers are offering",
    unit: "offers",
    action: "Start buying",
    icon: PackageSearch,
    // Buying is green, selling is orange, so the two choices are told apart at a glance.
    tone: {
      card: "hover:border-t-primary/60",
      solid: "bg-t-primary",
      text: "text-t-primary",
    },
  },
  {
    intent: "buy",
    labelKey: "market.iWantToSell",
    hint: "See what buyers are looking for",
    unit: "requests",
    action: "Start selling",
    icon: Store,
    tone: {
      card: "hover:border-t-cta/60",
      solid: "bg-t-cta",
      text: "text-t-cta",
    },
  },
] as const satisfies readonly {
  intent: PostIntent;
  labelKey: "market.iWantToBuy" | "market.iWantToSell";
  hint: string;
  unit: string;
  action: string;
  icon: unknown;
  tone: { card: string; solid: string; text: string };
}[];

/**
 * The home page's way into the marketplace: the same two choices the marketplace
 * opens with. Each opens it on that side, ready to pick a commodity.
 */
export function MarketBrowser({ posts, isPending }: { posts: MarketPost[]; isPending: boolean }) {
  const { t } = useLanguage();

  // Open listings on each side, counted the way the marketplace counts them.
  const counts = useMemo(() => {
    const open = posts.filter((post) => post.status === "Active" || post.status === "Closing Soon");
    return {
      sell: open.filter((post) => post.intent === "sell").length,
      buy: open.filter((post) => post.intent === "buy").length,
    };
  }, [posts]);

  return (
    <section
      id="market"
      className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-10 sm:px-5 sm:pt-14"
      aria-labelledby="market-heading"
    >
      <h2
        id="market-heading"
        className="text-center font-display text-3xl font-bold text-t-ink sm:text-4xl md:text-5xl"
      >
        {t("market.titleBefore")}
        <span className="italic text-t-primary">{t("market.titleAccent")}</span>
        {t("market.titleAfter")}
      </h2>

      <div className="mx-auto mt-8 grid max-w-4xl gap-5 sm:mt-10 sm:grid-cols-2">
        {DOORS.map(({ intent, labelKey, hint, unit, action, icon: Icon, tone }) => (
          <Link
            key={intent}
            to="/explore/offers"
            search={{ intent }}
            className={cn(
              "group flex flex-col rounded-3xl border border-t-border bg-t-surface p-7 text-left shadow-[var(--ank-elev)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--ank-elev-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary sm:p-9",
              tone.card,
            )}
          >
            <span
              className={cn(
                "grid h-12 w-12 place-items-center rounded-2xl text-white shadow-sm transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none",
                tone.solid,
              )}
            >
              <Icon className="h-6 w-6" aria-hidden />
            </span>
            <span className="mt-5 font-display text-2xl font-bold text-t-ink sm:text-3xl">
              {t(labelKey)}
            </span>
            <span className="mt-1.5 text-sm text-t-muted sm:text-base">{hint}</span>
            <span className="mt-8 flex items-center justify-between gap-3">
              <span className="text-sm text-t-muted">
                {isPending ? (
                  "\u00a0"
                ) : (
                  <>
                    <strong className={cn("text-base font-bold tabular-nums", tone.text)}>
                      {counts[intent].toLocaleString()}
                    </strong>{" "}
                    {unit} available
                  </>
                )}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-white shadow-sm",
                  tone.solid,
                )}
              >
                {action}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
