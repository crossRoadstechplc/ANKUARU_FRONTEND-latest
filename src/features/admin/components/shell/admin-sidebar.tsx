import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { useAdminAccess } from "@/features/admin/hooks/use-admin-access";
import { useNavBadges } from "@/features/admin/hooks/use-nav-badges";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/components/ui/tooltip";
import { BrandMark } from "@/shared/components/layout/brand-logo";
import { cn } from "@/shared/lib/utils";

import { isActive, visibleNav, type AdminNavGroup, type AdminNavItem } from "./admin-nav";
import { useLanguage } from "@/shared/i18n/use-language";
import { formatNumber } from "@/shared/i18n/translate";

/**
 * The admin navigation, in two parts: a slim rail with one icon per area the
 * admin's role allows, and beside it the pages of the current area (the one
 * holding the open page). Collapsed, only the rail shows.
 */
export function AdminSidebar({
  collapsed = false,
  docked = false,
  onNavigate,
}: {
  collapsed?: boolean;
  /** Docked beside the page: on tablet widths only the rail shows, leaving room for the page. */
  docked?: boolean;
  onNavigate?: () => void;
}) {
  const { t, tx } = useLanguage();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const nav = visibleNav(useAdminAccess().permissions).filter((group) => !group.hidden);
  const badges = useNavBadges();
  const countOf = (item: AdminNavItem) => (item.badge ? badges[item.badge] : 0);
  const groupCount = (group: AdminNavGroup) =>
    group.items.reduce((sum, item) => sum + countOf(item), 0);

  // The area holding the open page; the first one (the dashboard) otherwise.
  const current =
    nav.find((group) => group.items.some((item) => isActive(item, pathname))) ?? nav[0];

  return (
    <div className="admin-sidebar flex h-full bg-[var(--as-bg)] text-[var(--as-text)]">
      {/* The rail: one icon per area. */}
      <div className="flex w-16 shrink-0 flex-col items-center border-r border-[var(--as-border)] bg-[var(--as-rail)] py-3">
        <Link
          to="/admin"
          onClick={onNavigate}
          aria-label={t("adm.ankuaruAdminConsoleDashboard")}
          className="mb-3 grid h-10 w-10 place-items-center"
        >
          <BrandMark onDark withName={false} className="text-[19px]" />
        </Link>
        <nav
          aria-label={t("adm.adminAreas")}
          className="admin-sidebar-scroll w-full flex-1 overflow-y-auto"
        >
          <ul className="flex flex-col items-center gap-1.5">
            {nav.map((group) => (
              <li key={group.label}>
                <RailIcon
                  group={group}
                  active={group === current}
                  pathname={pathname}
                  count={groupCount(group)}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </nav>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              to="/"
              aria-label={t("adm.backToTheMarketplace")}
              className="mt-2 grid h-11 w-11 place-items-center rounded-xl text-[var(--as-label)] transition-colors hover:bg-[var(--as-hover)] hover:text-[var(--as-fg)]"
            >
              <ArrowLeft className="h-[18px] w-[18px]" aria-hidden />
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">{t("offer.marketplace")}</TooltipContent>
        </Tooltip>
      </div>

      {/* The current area's pages. */}
      {!collapsed && current && (
        <nav
          aria-label={tx(current.label)}
          className={cn(
            "admin-sidebar-scroll min-w-0 flex-1 flex-col overflow-y-auto px-2 py-4",
            docked ? "hidden lg:flex" : "flex",
          )}
        >
          <p className="mb-3 px-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--as-label)]">
            {tx(current.label)}
          </p>
          <ul className="space-y-0.5">
            {current.items.map((item) => (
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
        </nav>
      )}
    </div>
  );
}

/** An area's icon: opens its current page (or its first), with a dot when work is waiting. */
function RailIcon({
  group,
  active,
  pathname,
  count,
  onNavigate,
}: {
  group: AdminNavGroup;
  active: boolean;
  pathname: string;
  count: number;
  onNavigate: (() => void) | undefined;
}) {
  const { t, tx } = useLanguage();
  const target = group.items.find((item) => isActive(item, pathname)) ?? group.items[0]!;
  const Icon = group.icon;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          to={target.to}
          onClick={onNavigate}
          aria-label={
            count > 0
              ? t("adm.groupWaiting", { group: tx(group.label), count: formatNumber(count) })
              : tx(group.label)
          }
          aria-current={active ? "true" : undefined}
          className={cn(
            "relative grid h-11 w-11 place-items-center rounded-xl transition-colors",
            active
              ? "bg-[var(--as-active)] text-[var(--as-active-fg)] shadow-[inset_3px_0_0_var(--as-indicator)]"
              : "text-[var(--as-label)] hover:bg-[var(--as-hover)] hover:text-[var(--as-fg)]",
          )}
        >
          <Icon className="h-5 w-5" aria-hidden />
          {count > 0 && (
            <span
              aria-hidden
              className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--as-indicator)] ring-2 ring-[var(--as-rail)]"
            />
          )}
        </Link>
      </TooltipTrigger>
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
        "flex h-9 items-center gap-2 rounded-lg px-2.5 text-[13px] transition-colors",
        active
          ? "bg-[var(--as-active)] font-semibold text-[var(--as-active-fg)]"
          : "text-[var(--as-text)] hover:bg-[var(--as-hover)] hover:text-[var(--as-fg)]",
      )}
    >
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
      className="min-w-5 rounded-full bg-[var(--as-indicator)] px-1.5 text-center text-[11px] font-bold leading-5 text-[var(--as-bg)]"
      aria-label={t("adm.waitingCount", { count: formatNumber(count) })}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
