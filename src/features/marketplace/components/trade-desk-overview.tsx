import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  Boxes,
  FileCheck2,
  Landmark,
  LockKeyhole,
  Route,
  ShieldCheck,
  Truck,
} from "lucide-react";

import { Reveal } from "@/shared/components/reveal";
import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";

const services = [
  {
    icon: Landmark,
    label: "Finance",
    title: "Prepare trade-ready requests",
    body: "Keep specifications, volumes, counterparties, and shipment windows together before approaching finance partners.",
    status: "Planned rail",
  },
  {
    icon: Truck,
    label: "Move",
    title: "Coordinate the movement",
    body: "Make origin, packaging, delivery point, and export timing visible from the first inquiry.",
    status: "Coming next",
  },
  {
    icon: ShieldCheck,
    label: "Protect",
    title: "Trade with more confidence",
    body: "Verified profiles, phone checks, response history, and structured listing data reduce avoidable uncertainty.",
    status: "Available now",
  },
  {
    icon: FileCheck2,
    label: "Comply",
    title: "Keep the paperwork close",
    body: "Capture grades, certifications, packaging, and commercial terms as part of the listing workflow.",
    status: "Available now",
  },
] as const;

const marketRows = [
  {
    name: "Export coffee",
    code: "COFFEE",
    value: "Browse supply",
    trend: "—",
    category: "coffee" as const,
  },
  {
    name: "Oilseeds",
    code: "OILSEEDS",
    value: "Browse demand",
    trend: "—",
    category: "oil-seeds" as const,
  },
  {
    name: "Pulses",
    code: "PULSES",
    value: "Browse listings",
    trend: "—",
    category: "pulses-legumes" as const,
  },
] as const;

export function TradeDeskOverview() {
  const { posts } = useMarketPosts();
  const activePosts = posts.filter(
    (post) => post.status === "Active" || post.status === "Closing Soon",
  );
  const verified = activePosts.filter((post) => post.verifiedSupplier).length;

  return (
    <section
      id="trade-desk"
      className="border-y border-t-border bg-t-surface/70 py-12 sm:py-16"
      aria-labelledby="trade-desk-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-t-cta">
                The ANKUARU trade desk
              </p>
              <h2
                id="trade-desk-heading"
                className="mt-2 font-display text-3xl font-semibold tracking-tight text-t-ink sm:text-4xl"
              >
                From market discovery to trade execution.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-t-muted sm:text-base">
                One workspace for finding supply, publishing demand, qualifying counterparties, and
                preparing the details that make a commodity trade move.
              </p>
            </div>
            <Link
              to="/explore/offers"
              className="ank-btn inline-flex h-11 w-fit items-center gap-2 rounded-xl bg-t-primary px-4 text-sm font-bold text-white"
            >
              Open market terminal
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </Reveal>

        <div className="mt-8 grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
          <Reveal>
            <div className="overflow-hidden rounded-3xl border border-t-border bg-t-bg shadow-[0_18px_45px_-30px_oklch(0.3_0.1_255_/_0.38)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-t-border px-5 py-4 sm:px-6">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-t-primary text-white">
                    <BarChart3 className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-t-ink">Market terminal</p>
                    <p className="text-xs text-t-muted">
                      Structured opportunities, not retail noise
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-t-success/10 px-2.5 py-1 text-[11px] font-bold text-t-success">
                  <span className="h-1.5 w-1.5 rounded-full bg-t-success" aria-hidden />
                  Desk active
                </span>
              </div>
              <div className="grid grid-cols-3 border-b border-t-border bg-t-surface">
                <div className="border-r border-t-border px-4 py-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-t-muted">
                    Active posts
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold text-t-ink">
                    {activePosts.length}
                  </p>
                </div>
                <div className="border-r border-t-border px-4 py-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-t-muted">
                    Verified
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold text-t-ink">{verified}</p>
                </div>
                <div className="px-4 py-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-t-muted">
                    Regions
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold text-t-ink">
                    {new Set(activePosts.map((post) => post.region).filter(Boolean)).size}
                  </p>
                </div>
              </div>
              <div className="divide-y divide-t-border">
                {marketRows.map((row) => (
                  <Link
                    key={row.code}
                    to="/explore/offers"
                    search={{ category: row.category }}
                    className="ank-btn group flex items-center justify-between gap-4 px-5 py-4 hover:bg-t-surface sm:px-6"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-t-border bg-t-surface text-t-primary">
                        <Boxes className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold text-t-ink">
                          {row.name}
                        </span>
                        <span className="block text-[10px] font-bold tracking-[0.14em] text-t-muted">
                          {row.code}
                        </span>
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-3 text-right">
                      <span>
                        <span className="block text-xs font-semibold text-t-ink">{row.value}</span>
                        <span className="block text-[11px] font-bold text-t-success">
                          {row.trend} activity
                        </span>
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 text-t-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden
                      />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal delay={1}>
            <div className="grid gap-3 sm:grid-cols-2">
              {services.map(({ icon: Icon, label, title, body, status }) => (
                <article key={label} className="rounded-2xl border border-t-border bg-t-bg p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-t-primary/10 text-t-primary">
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="rounded-full border border-t-border bg-t-surface px-2 py-1 text-[10px] font-bold text-t-muted">
                      {status}
                    </span>
                  </div>
                  <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-t-cta">
                    {label}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-t-ink">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-t-muted">{body}</p>
                </article>
              ))}
            </div>
          </Reveal>
        </div>

        <Reveal delay={2}>
          <div className="mt-6 grid gap-3 rounded-2xl border border-t-primary/15 bg-t-primary/[0.04] p-5 sm:grid-cols-3 sm:p-6">
            <div className="flex gap-3">
              <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-t-success" aria-hidden />
              <div>
                <p className="text-sm font-bold text-t-ink">Verified counterparties</p>
                <p className="mt-1 text-xs leading-relaxed text-t-muted">
                  Business identity and contact signals stay visible around every opportunity.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-t-success" aria-hidden />
              <div>
                <p className="text-sm font-bold text-t-ink">Commercial privacy</p>
                <p className="mt-1 text-xs leading-relaxed text-t-muted">
                  Choose when prices are shown and move sensitive terms into an inquiry.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Route className="mt-0.5 h-5 w-5 shrink-0 text-t-success" aria-hidden />
              <div>
                <p className="text-sm font-bold text-t-ink">Execution-ready records</p>
                <p className="mt-1 text-xs leading-relaxed text-t-muted">
                  Grade, origin, volume, packaging, and delivery context travel with the listing.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
