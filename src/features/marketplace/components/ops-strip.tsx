import { Link } from "@tanstack/react-router";
import { BadgeCheck, Search, ShoppingBag, Store } from "lucide-react";
import { useMemo } from "react";

import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";
import { cn } from "@/shared/lib/utils";

function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatShortDate(d: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

type OpsStripProps = {
  variant?: "full" | "compact";
  name?: string;
  className?: string;
};

export function OpsStrip({ variant = "full", name = "Trader", className }: OpsStripProps) {
  const now = useMemo(() => new Date(), []);
  const greeting = greetingForHour(now.getHours());

  const { posts } = useMarketPosts();
  const stats = useMemo(() => {
    const active = posts.filter((p) => p.status === "Active" || p.status === "Closing Soon");
    return {
      active: active.length,
      buy: active.filter((p) => p.intent === "buy").length,
      sell: active.filter((p) => p.intent === "sell").length,
      verified: active.filter((p) => p.verifiedSupplier).length,
    };
  }, [posts]);

  const kpis = [
    {
      label: "Active Listings",
      value: stats.active,
      search: {} as const,
      icon: Search,
    },
    {
      label: "Buying",
      value: stats.buy,
      search: { intent: "buy" as const },
      icon: ShoppingBag,
    },
    {
      label: "Selling",
      value: stats.sell,
      search: { intent: "sell" as const },
      icon: Store,
    },
    {
      label: "Verified",
      value: stats.verified,
      search: { verified: "yes" as const },
      icon: BadgeCheck,
    },
  ];

  return (
    <section
      className={cn("bg-transparent", variant === "compact" ? "py-4" : "py-6", className)}
      aria-label="Market snapshot"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-t-muted">
            {formatShortDate(now)}
          </p>
          <p
            className={cn(
              "mt-1 font-display font-semibold tracking-tight text-t-ink",
              variant === "compact" ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl",
            )}
          >
            {greeting}, {name}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Link
                key={kpi.label}
                to="/explore/offers"
                search={kpi.search}
                className="ank-card ank-surface flex items-center justify-between gap-2 rounded-2xl px-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-t-muted">
                    {kpi.label}
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold tabular-nums tracking-tight text-t-ink">
                    {kpi.value}
                  </p>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-t-primary/8 text-t-primary">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
