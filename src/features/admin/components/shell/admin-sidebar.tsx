import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useId, useState } from "react";

import { useAdminAccess } from "@/features/admin/hooks/use-admin-access";
import { useNavBadges } from "@/features/admin/hooks/use-nav-badges";
import { STAFF_ROLE_LABELS } from "@/features/admin/lib/roles";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/components/ui/tooltip";
import { BrandMark } from "@/shared/components/layout/brand-logo";
import { cn } from "@/shared/lib/utils";

import { isActive, visibleNav, type AdminNavGroup, type AdminNavItem } from "./admin-nav";
import { useLanguage } from "@/shared/i18n/use-language";
import { formatNumber } from "@/shared/i18n/translate";

/**
 * The admin navigation: one entry per area the admin's role allows, each
 * named, and clicking an area drops its pages down beneath it; clicking again
 * folds them away. Every area starts closed. An area with a single page opens
 * that page directly. Docked beside the page, a button beside the logo folds
 * the sidebar down to its icons; clicking an area with several pages then
 * unfolds it with that area open. The mobile menu (`docked` off) shows the
 * same named list, never folded.
 */
export function AdminSidebar({
  docked = false,
  collapsed = false,
  onToggleCollapsed,
  onNavigate,
}: {
  /** Docked beside the page, rather than in the mobile menu. */
  docked?: boolean;
  /** Docked and folded down to icons. */
  collapsed?: boolean;
  /** Docked: folds or unfolds the sidebar; shows the button that does it. */
  onToggleCollapsed?: () => void;
  onNavigate?: () => void;
}) {
  const { t } = useLanguage();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const access = useAdminAccess();
  const nav = visibleNav(access.permissions).filter((group) => !group.hidden);
  // Beside the logo, like the trader dashboard: the staff member's role, then ANKUARU.
  const roleLabel = access.role ? STAFF_ROLE_LABELS[access.role] : t("adm.staff");
  const badges = useNavBadges();
  const countOf = (item: AdminNavItem) => (item.badge ? badges[item.badge] : 0);
  const groupCount = (group: AdminNavGroup) =>
    group.items.reduce((sum, item) => sum + countOf(item), 0);
  const listPrefix = useId();
  // Areas named, their pages dropping down beneath them: always in the mobile menu.
  const named = !(docked && collapsed);

  // The area holding the open page; the first one (the dashboard) otherwise.
  const current =
    nav.find((group) => group.items.some((item) => isActive(item, pathname))) ?? nav[0];

  // The areas dropped open. Every area starts closed on each visit.
  const [openSections, setOpenSections] = useState<string[]>([]);
  const toggleSection = (label: string) =>
    setOpenSections((open) =>
      open.includes(label) ? open.filter((item) => item !== label) : [...open, label],
    );

  const collapseButton = docked && onToggleCollapsed && (
    <CollapseButton collapsed={collapsed} onToggle={onToggleCollapsed} />
  );

  return (
    <div
      className={cn(
        "admin-sidebar flex h-full flex-col bg-[var(--as-rail)] py-3 text-[var(--as-text)]",
        named ? "w-full px-2.5" : "w-14 items-center",
      )}
    >
      {/* The logo, with the fold button beside it (or under it, folded). */}
      <div
        className={cn(
          "mb-3 flex items-center",
          named ? "justify-between gap-2" : "flex-col gap-1.5",
        )}
      >
        <Link
          to="/admin"
          onClick={onNavigate}
          aria-label={t("adm.ankuaruAdminConsoleDashboard")}
          className={cn("flex h-10 min-w-0 items-center", named ? "px-2" : "w-10 justify-center")}
        >
          {named ? (
            <BrandMark
              onDark
              title={roleLabel}
              titleClassName="text-[15px]"
              className="text-[19px]"
            />
          ) : (
            <BrandMark onDark withName={false} className="text-[19px]" />
          )}
        </Link>
        {collapseButton}
      </div>
      <nav
        aria-label={t("adm.adminAreas")}
        className="admin-sidebar-scroll w-full flex-1 overflow-y-auto"
      >
        <ul className={cn("flex flex-col gap-1.5", !named && "items-center")}>
          {nav.map((group) => {
            const dropped = named && openSections.includes(group.label);
            const listId = `${listPrefix}-${group.label.replace(/\W+/g, "-")}`;
            return (
              <li key={group.label}>
                <RailIcon
                  group={group}
                  expanded={named}
                  active={group === current}
                  open={dropped}
                  panelId={listId}
                  count={groupCount(group)}
                  onToggle={() => {
                    if (named) return toggleSection(group.label);
                    // Folded: unfold with this area's pages showing.
                    setOpenSections((open) =>
                      open.includes(group.label) ? open : [...open, group.label],
                    );
                    onToggleCollapsed?.();
                  }}
                  onNavigate={onNavigate}
                />
                {dropped && group.items.length > 1 && (
                  <ul
                    id={listId}
                    className="mt-1 ml-[1.375rem] space-y-0.5 border-l border-[var(--as-hover)] pl-2 animate-in fade-in slide-in-from-top-1 duration-150"
                  >
                    {group.items.map((item) => (
                      <li key={item.to}>
                        <Entry
                          item={item}
                          active={isActive(item, pathname)}
                          count={countOf(item)}
                          onNavigate={() => onNavigate?.()}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
      {named ? (
        <Link
          to="/"
          onClick={onNavigate}
          className="mt-2 flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium text-[var(--as-label)] transition-colors hover:bg-[var(--as-hover)] hover:text-[var(--as-fg)]"
        >
          <ArrowLeft className="h-[18px] w-[18px] shrink-0" aria-hidden />
          <span className="truncate">{t("adm.backToTheMarketplace")}</span>
        </Link>
      ) : (
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              to="/"
              aria-label={t("adm.backToTheMarketplace")}
              className="mt-2 grid h-10 w-10 place-items-center rounded-xl text-[var(--as-label)] transition-colors hover:bg-[var(--as-hover)] hover:text-[var(--as-fg)]"
            >
              <ArrowLeft className="h-[18px] w-[18px]" aria-hidden />
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">{t("offer.marketplace")}</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}

/**
 * An area's entry: its icon, and its name when `expanded`. With several pages
 * it drops them down; with one it goes straight to that page. A dot (or,
 * expanded, a count) shows when work is waiting.
 */
function RailIcon({
  group,
  expanded,
  active,
  open,
  panelId,
  count,
  onToggle,
  onNavigate,
}: {
  group: AdminNavGroup;
  expanded: boolean;
  active: boolean;
  open: boolean;
  panelId: string;
  count: number;
  onToggle: () => void;
  onNavigate: (() => void) | undefined;
}) {
  const { t, tx } = useLanguage();
  const Icon = group.icon;
  const label =
    count > 0
      ? t("adm.groupWaiting", { group: tx(group.label), count: formatNumber(count) })
      : tx(group.label);
  const single = group.items.length === 1 ? group.items[0] : undefined;
  const className = cn(
    "relative rounded-xl transition-colors",
    expanded
      ? "flex h-10 w-full items-center gap-3 px-3 text-left text-sm font-medium"
      : "grid h-10 w-10 place-items-center",
    active || (open && !expanded)
      ? "bg-[var(--as-active)] text-[var(--as-active-fg)]"
      : "text-[var(--as-label)] hover:bg-[var(--as-hover)] hover:text-[var(--as-fg)]",
    active && "shadow-[inset_3px_0_0_var(--as-indicator)]",
  );
  const content = expanded ? (
    <>
      <Icon className="h-5 w-5 shrink-0" aria-hidden />
      <span className="flex-1 truncate">{tx(group.label)}</span>
      {count > 0 && !open && <CountBadge count={count} />}
      {!single && (
        <ChevronDown
          className={cn("h-4 w-4 shrink-0 opacity-60 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      )}
    </>
  ) : (
    <>
      <Icon className="h-5 w-5" aria-hidden />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--as-indicator)] ring-2 ring-[var(--as-rail)]"
        />
      )}
    </>
  );
  const control = single ? (
    <Link
      to={single.to}
      onClick={onNavigate}
      aria-label={label}
      aria-current={active ? "true" : undefined}
      className={className}
    >
      {content}
    </Link>
  ) : (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      aria-current={active ? "true" : undefined}
      className={className}
    >
      {content}
    </button>
  );
  // Named entries need no tooltip.
  if (expanded) return control;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{control}</TooltipTrigger>
      <TooltipContent side="right">
        {tx(group.label)}
        {count > 0 && ` · ${t("adm.waitingCount", { count: formatNumber(count) })}`}
      </TooltipContent>
    </Tooltip>
  );
}

function Entry({
  item,
  active,
  count,
  onNavigate,
}: {
  item: AdminNavItem;
  active: boolean;
  count: number;
  onNavigate: () => void;
}) {
  const { t, tx } = useLanguage();
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={tx(item.label)}
      className={cn(
        "group relative flex items-center gap-2.5 rounded-xl px-2.5 text-sm transition-colors",
        "min-h-9",
        active
          ? "bg-[var(--as-active)] font-semibold text-[var(--as-active-fg)]"
          : "text-[var(--as-label)] hover:bg-[var(--as-hover)] hover:text-[var(--as-fg)]",
      )}
    >
      {/* A dot that fills in for the open page, a quick "you are here". */}
      <span
        aria-hidden
        className={cn(
          "h-1.5 w-1.5 shrink-0 rounded-full transition-colors",
          active ? "bg-[var(--as-indicator)]" : "bg-current opacity-40 group-hover:opacity-70",
        )}
      />
      <span className="flex-1 truncate">{tx(item.label)}</span>
      {count > 0 && <CountBadge count={count} />}
      {item.demo && count === 0 && (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400/60"
          title={t("adm.demoDataNotYetConnected")}
          aria-label={t("adm.demoData")}
        />
      )}
    </Link>
  );
}

/** A small pill with the number of things waiting. */
function CountBadge({ count }: { count: number }) {
  const { t } = useLanguage();
  return (
    <span
      className="min-w-5 rounded-full bg-[var(--as-indicator)] px-1.5 text-center text-[11px] font-bold leading-5 text-[#15301f]"
      aria-label={t("adm.waitingCount", { count: formatNumber(count) })}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

/** Docked: folds the sidebar down to its icons, or unfolds it. */
function CollapseButton({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { t } = useLanguage();
  const label = collapsed ? t("dash.expandSidebar") : t("dash.collapseSidebar");
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onToggle}
          aria-label={label}
          aria-expanded={!collapsed}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[var(--as-label)] transition-colors hover:bg-[var(--as-hover)] hover:text-[var(--as-fg)]"
        >
          <Icon className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}
