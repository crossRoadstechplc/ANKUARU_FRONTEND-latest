import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown, ChevronLeft, ChevronRight, Plus } from "lucide-react";

import { useTraderUiStore } from "@/features/dashboard/stores/trader-ui-store";
import { useUnreadConversations } from "@/features/negotiation/hooks/use-conversations";
import { BrandMark } from "@/shared/components/layout/brand-logo";
import { cn } from "@/shared/lib/utils";

import { isActive, TRADER_NAV } from "./trader-nav";
import { useLanguage } from "@/shared/i18n/use-language";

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
  const { t } = useLanguage();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // Conversations with unread entries, either side.
  const newInquiries = useUnreadConversations();
  const collapsedGroups = useTraderUiStore((state) => state.collapsedGroups);
  const toggleGroup = useTraderUiStore((state) => state.toggleGroup);

  return (
    <div className="flex h-full flex-col border-r border-t-border bg-t-surface">
      <Link
        to="/"
        aria-label={t("dash.home")}
        title={t("dash.home")}
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-t-border",
          collapsed ? "justify-center px-2" : "gap-3 px-5",
        )}
      >
        {collapsed ? (
          <BrandMark withName={false} className="text-[19px]" />
        ) : (
          <BrandMark title={t("dash.brandTitle")} accent="text-[#a55b00]" className="text-[19px]" />
        )}
      </Link>

      <div className={cn("shrink-0 pt-4", collapsed ? "px-2" : "px-4")}>
        <Link
          to="/dashboard/post-listing"
          search={{}}
          onClick={onNavigate}
          aria-label={collapsed ? t("nav.post") : undefined}
          title={collapsed ? t("nav.post") : undefined}
          className="flex h-9 items-center justify-center gap-2 rounded-md bg-t-primary text-sm font-medium text-white shadow-sm transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" aria-hidden />
          {!collapsed && t("nav.post")}
        </Link>
      </div>

      <nav aria-label={t("dash.navLabel")} className="flex-1 overflow-y-auto py-3">
        {TRADER_NAV.map((group) => {
          // In the icon-only sidebar every section stays open: it has no headers to fold.
          const folded = !collapsed && collapsedGroups.includes(group.label);
          const listId = `trader-nav-${group.label.replaceAll(".", "-")}`;
          // A folded section still shows that new messages are waiting inside it.
          const hiddenUnread =
            folded && group.items.some((item) => item.to === "/dashboard/inquiries")
              ? newInquiries
              : 0;
          return (
            <div key={group.label} className="mb-3 last:mb-0">
              {collapsed ? (
                <p className="sr-only">{t(group.label)}</p>
              ) : (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.label)}
                  aria-expanded={!folded}
                  aria-controls={listId}
                  className="mb-1 flex w-full items-center gap-2 px-6 py-1 text-left text-xs text-t-muted hover:text-t-ink focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-t-primary"
                >
                  <span className="flex-1">{t(group.label)}</span>
                  {hiddenUnread > 0 && (
                    <span className="grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-medium leading-none text-white">
                      {hiddenUnread}
                      <span className="sr-only">{t("dash.newSr")}</span>
                    </span>
                  )}
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 transition-transform",
                      folded && "-rotate-90",
                    )}
                    aria-hidden
                  />
                </button>
              )}
              <ul
                id={listId}
                hidden={folded}
                className={cn("space-y-1", collapsed ? "px-2" : "px-2")}
              >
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
                        title={collapsed ? t(item.label) : undefined}
                        className={cn(
                          "relative flex h-10 items-center gap-2.5 rounded-md text-sm transition-colors",
                          collapsed ? "justify-center" : "px-4",
                          active
                            ? "bg-t-soft font-medium text-t-primary"
                            : "text-t-ink/80 hover:bg-t-bg hover:text-t-ink",
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden />
                        <span className={cn(collapsed && "sr-only")}>{t(item.label)}</span>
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
                            <span className="sr-only">{t("dash.newSr")}</span>
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-t-border">
        {!collapsed && (
          <Link
            to="/explore/offers"
            onClick={onNavigate}
            className="flex h-10 items-center px-6 text-sm text-t-muted hover:text-t-primary"
          >
            {t("dash.backToMarket")}
          </Link>
        )}
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? t("dash.expandSidebar") : t("dash.collapseSidebar")}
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
