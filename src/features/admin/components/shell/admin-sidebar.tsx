import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { useEffect, type ReactNode } from "react";

import { useAdminAccess } from "@/features/admin/hooks/use-admin-access";
import { useNavBadges } from "@/features/admin/hooks/use-nav-badges";
import { useAdminUiStore } from "@/features/admin/stores/admin-ui-store";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/components/ui/tooltip";
import { BrandWordmark } from "@/shared/components/layout/brand-logo";
import { useHydrated } from "@/shared/lib/persisted-store";
import { cn } from "@/shared/lib/utils";

import { isActive, visibleNav, type AdminNavGroup, type AdminNavItem } from "./admin-nav";

/**
 * The admin navigation: a light panel with the brand on top and one row per
 * section. Sections with several pages expand into a shaded block and
 * remember whether they are open; collapsed mode keeps one icon per section.
 */
export function AdminSidebar({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  useHydrated(useAdminUiStore);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const nav = visibleNav(useAdminAccess().permissions).filter(
    (group) =>
      group.label === "Overview" ||
      group.label === "Analytics" ||
      group.label === "Listings" ||
      group.label === "Trader interactions" ||
      group.label === "Catalog" ||
      group.label === "Content & rates" ||
      group.label === "People & access" ||
      group.heading === "System",
  );
  const { openSections, toggleSection, openSection } = useAdminUiStore();
  const badges = useNavBadges();
  const countOf = (item: AdminNavItem) => (item.badge ? badges[item.badge] : 0);

  // The section holding the current page opens, wherever the page was opened from.
  const activeGroup = nav.find((group) => group.items.some((item) => isActive(item, pathname)));
  const activeLabel = activeGroup && activeGroup.items.length > 1 ? activeGroup.label : null;
  useEffect(() => {
    if (activeLabel) openSection(activeLabel);
  }, [activeLabel, openSection]);

  return (
    <div className="admin-sidebar flex h-full flex-col border-r border-[var(--as-border)] bg-[var(--as-bg)] text-[var(--as-text)]">
      <Link
        to="/admin"
        onClick={onNavigate}
        aria-label="Ankuaru admin console, dashboard"
        className={cn(
          "flex h-[60px] shrink-0 items-center border-b border-[var(--as-border)]",
          collapsed ? "justify-center px-2" : "gap-3 px-5",
        )}
      >
        {collapsed ? (
          <img src="/ankuaru-icon.svg" alt="" width={32} height={32} className="h-8 w-8" />
        ) : (
          <>
            <BrandWordmark onDark className="text-[24px]" />
            <span className="mt-1 rounded border border-[var(--as-border)] px-1.5 py-px text-[10px] font-semibold uppercase tracking-wider text-[var(--as-label)]">
              Admin
            </span>
          </>
        )}
      </Link>

      <nav aria-label="Admin" className="admin-sidebar-scroll flex-1 overflow-y-auto py-3">
        <ul className={cn("space-y-1", collapsed && "px-2")}>
          {nav.map((group) =>
            collapsed ? (
              <li key={group.label}>
                <GroupIcon group={group} pathname={pathname} onNavigate={onNavigate} />
              </li>
            ) : group.items.length === 1 ? (
              <li key={group.label} className="px-2">
                <Entry
                  item={group.items[0]!}
                  icon={group.icon}
                  active={isActive(group.items[0]!, pathname)}
                  count={countOf(group.items[0]!)}
                  onNavigate={() => onNavigate?.()}
                />
              </li>
            ) : (
              <li key={group.label}>
                <Section
                  group={group}
                  open={openSections.includes(group.label)}
                  active={group.label === activeGroup?.label}
                  count={group.items.reduce((sum, item) => sum + countOf(item), 0)}
                  onToggle={() => toggleSection(group.label)}
                >
                  {group.items.map((item) => (
                    <li key={item.to}>
                      <Entry
                        item={item}
                        nested
                        active={isActive(item, pathname)}
                        count={countOf(item)}
                        onNavigate={() => onNavigate?.()}
                      />
                    </li>
                  ))}
                </Section>
              </li>
            ),
          )}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-[var(--as-border)] p-2">
        <Link
          to="/"
          aria-label="Back to the marketplace"
          className={cn(
            "flex h-10 items-center gap-3 rounded-lg text-sm text-[var(--as-label)] transition-colors hover:bg-[var(--as-hover)] hover:text-[var(--as-fg)]",
            collapsed ? "justify-center" : "px-3",
          )}
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
          {!collapsed && "Marketplace"}
        </Link>
      </div>
    </div>
  );
}

function Section({
  group,
  open,
  active,
  count,
  onToggle,
  children,
}: {
  group: AdminNavGroup;
  open: boolean;
  active: boolean;
  count: number;
  onToggle: () => void;
  children: ReactNode;
}) {
  const Icon = group.icon;
  const listId = `admin-nav-${group.label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div className={cn(open && "bg-[var(--as-section)] pb-1")}>
      <div className="px-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={onToggle}
          className={cn(
            "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm transition-colors hover:text-[var(--as-fg)]",
            !open && "hover:bg-[var(--as-hover)]",
            active ? "font-medium text-[var(--as-active-fg)]" : "text-[var(--as-text)]",
          )}
        >
          <Icon
            className={cn(
              "h-4 w-4 shrink-0",
              active ? "text-[var(--as-active-fg)]" : "text-[var(--as-label)]",
            )}
            aria-hidden
          />
          <span className="flex-1 truncate text-left">{group.label}</span>
          {!open && count > 0 && <CountBadge count={count} />}
          <ChevronDown
            className={cn(
              "h-4 w-4 text-[var(--as-label)] transition-transform",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </button>
      </div>
      {open && (
        <ul id={listId} className="space-y-0.5 px-2">
          {children}
        </ul>
      )}
    </div>
  );
}

function Entry({
  item,
  icon: Icon,
  active,
  nested = false,
  count,
  onNavigate,
}: {
  item: AdminNavItem;
  icon?: AdminNavGroup["icon"];
  active: boolean;
  nested?: boolean;
  count: number;
  onNavigate: () => void;
}) {
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={item.label}
      className={cn(
        "flex h-10 items-center gap-3 rounded-lg text-sm transition-colors",
        nested ? "pl-10 pr-3" : "px-3",
        active
          ? "bg-[var(--as-active)] font-medium text-[var(--as-active-fg)]"
          : "text-[var(--as-text)] hover:bg-[var(--as-hover)] hover:text-[var(--as-fg)]",
      )}
    >
      {Icon && (
        <Icon
          className={cn(
            "h-4 w-4 shrink-0",
            active ? "text-[var(--as-active-fg)]" : "text-[var(--as-label)]",
          )}
          aria-hidden
        />
      )}
      <span className="flex-1 truncate">{item.label}</span>
      {count > 0 && <CountBadge count={count} />}
      {item.demo && count === 0 && (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400/60"
          title="Demo data, not yet connected"
          aria-label="demo data"
        />
      )}
    </Link>
  );
}

/** Collapsed sidebar: the section's icon opens its current or first page. */
function GroupIcon({
  group,
  pathname,
  onNavigate,
}: {
  group: AdminNavGroup;
  pathname: string;
  onNavigate: (() => void) | undefined;
}) {
  const current = group.items.find((item) => isActive(item, pathname));
  const target = current ?? group.items[0]!;
  const Icon = group.icon;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          to={target.to}
          onClick={onNavigate}
          aria-label={group.label}
          aria-current={current ? "page" : undefined}
          className={cn(
            "flex h-10 items-center justify-center rounded-lg transition-colors",
            current
              ? "bg-[var(--as-active)] text-[var(--as-active-fg)]"
              : "text-[var(--as-label)] hover:bg-[var(--as-hover)] hover:text-[var(--as-fg)]",
          )}
        >
          <Icon className="h-[18px] w-[18px]" aria-hidden />
        </Link>
      </TooltipTrigger>
      <TooltipContent side="right">{group.label}</TooltipContent>
    </Tooltip>
  );
}

/** A small pill with the number of things waiting. */
function CountBadge({ count }: { count: number }) {
  return (
    <span
      className="min-w-5 rounded-full bg-[var(--t-accent-soft)] px-1.5 text-center text-[11px] font-semibold leading-5 text-[var(--t-accent-ink)]"
      aria-label={`${count} waiting`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
