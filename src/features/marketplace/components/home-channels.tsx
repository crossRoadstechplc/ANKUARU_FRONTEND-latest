import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ClipboardList, Gavel, LayoutDashboard, PackageSearch } from "lucide-react";

import { marketplaceChannels } from "@/features/marketplace/data/marketplace-channels";

const icons = {
  offers: PackageSearch,
  requests: ClipboardList,
  auctions: Gavel,
  workspace: LayoutDashboard,
};

export function HomeChannels() {
  return (
    <nav aria-label="Ways to trade" className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-14">
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-t-border bg-t-border sm:grid-cols-2 lg:grid-cols-4">
        {marketplaceChannels.map((channel) => {
          const Icon = icons[channel.id];
          return (
            <Link
              key={channel.id}
              to={channel.to}
              {...("search" in channel ? { search: channel.search } : {})}
              {...("hash" in channel ? { hash: channel.hash } : {})}
              className="group flex min-w-0 items-center gap-3 bg-t-surface p-5 transition-colors hover:bg-t-bg focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-t-primary"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-t-primary/5 text-t-primary">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 text-sm font-bold text-t-ink">
                  {channel.label}
                  {channel.availability === "planned" && (
                    <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-orange-900">
                      Soon
                    </span>
                  )}
                </span>
                <span className="mt-1 block text-xs text-t-muted">{channel.action}</span>
              </span>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-t-muted group-hover:text-t-primary"
                aria-hidden
              />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
