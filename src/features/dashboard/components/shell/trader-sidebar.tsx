import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

import { useSession } from "@/features/auth/hooks/use-session";
import { useMyInquiries } from "@/features/dashboard/hooks/use-trader-desk";
import { BrandWordmark } from "@/shared/components/layout/brand-logo";
import { cn } from "@/shared/lib/utils";

import { isActive, TRADER_NAV } from "./trader-nav";

/**
 * The workspace menu, docked on the left as in an Ant Design layout: brand,
 * a post button, grouped sections and a collapse trigger at the foot.
 */
export function TraderSidebar({
  collapsed = false,
  onToggle,
  onNavigate,
}: {
  collapsed?: boolean;
  /** Shown on desktop only; the mobile drawer has no collapse trigger. */
  onToggle?: () => void;
  onNavigate?: () => void;
}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user } = useSession();
  const { inquiries } = useMyInquiries();
  const newInquiries = inquiries.filter(
    (inquiry) => inquiry.seller_id === user?.id && inquiry.status === "New",
  ).length;

  return (
    <div className="flex h-full flex-col border-r border-t-border bg-t-surface">
      <Link
        to="/"
        aria-label="ankuaru home"
        title="ankuaru home"
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-t-border",
          collapsed ? "justify-center px-2" : "gap-3 px-5",
        )}
      >
        {collapsed ? (
          <img src="/ankuaru-icon.svg" alt="" width={32} height={32} className="h-8 w-8" />
        ) : (
          <>
            <BrandWordmark className="text-[24px]" />
            <span className="mt-1 rounded border border-t-border px-1.5 py-px text-[10px] font-semibold uppercase tracking-wider text-t-muted">
              Trader
            </span>
          </>
        )}
      </Link>

      <div className={cn("shrink-0 pt-4", collapsed ? "px-2" : "px-4")}>
        <Link
          to="/dashboard/post-listing"
          search={{}}
          onClick={onNavigate}
          aria-label={collapsed ? "Post a listing" : undefined}
          title={collapsed ? "Post a listing" : undefined}
          className="flex h-9 items-center justify-center gap-2 rounded-md bg-t-primary text-sm font-medium text-white shadow-sm transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" aria-hidden />
          {!collapsed && "Post a listing"}
        </Link>
      </div>

      <nav aria-label="Dashboard" className="flex-1 overflow-y-auto py-3">
        {TRADER_NAV.map((group) => (
          <div key={group.label} className="mb-3 last:mb-0">
            {collapsed ? (
              <p className="sr-only">{group.label}</p>
            ) : (
              <p className="mb-1 px-6 text-xs text-t-muted">{group.label}</p>
            )}
            <ul className={cn("space-y-1", collapsed ? "px-2" : "px-2")}>
              {group.items.map((item) => {
                const active = isActive(item, pathname);
                const Icon = item.icon;
                const badge = item.to === "/dashboard/inquiries" && newInquiries > 0;
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      search={{}}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "relative flex h-10 items-center gap-2.5 rounded-md text-sm transition-colors",
                        collapsed ? "justify-center" : "px-4",
                        active
                          ? "bg-t-soft font-medium text-t-primary"
                          : "text-t-ink/80 hover:bg-t-bg hover:text-t-ink",
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden />
                      <span className={cn(collapsed && "sr-only")}>{item.label}</span>
                      {badge && (
                        <span
                          className={cn(
                            "grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1.5 text-[11px] font-medium leading-none text-white",
                            collapsed
                              ? "absolute right-1 top-1 h-4 min-w-4 px-1 text-[10px]"
                              : "ml-auto",
                          )}
                        >
                          {newInquiries}
                          <span className="sr-only"> new</span>
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-t-border">
        {!collapsed && (
          <Link
            to="/explore/offers"
            onClick={onNavigate}
            className="flex h-10 items-center px-6 text-sm text-t-muted hover:text-t-primary"
          >
            ← Back to the market
          </Link>
        )}
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-12 w-full items-center justify-center border-t border-t-border text-t-muted hover:bg-t-bg hover:text-t-ink"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
