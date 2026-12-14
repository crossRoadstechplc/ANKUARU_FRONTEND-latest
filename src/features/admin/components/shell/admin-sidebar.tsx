import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { useAdminAccess } from "@/features/admin/hooks/use-admin-access";
import { useNavBadges } from "@/features/admin/hooks/use-nav-badges";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/components/ui/tooltip";
import { BrandMark } from "@/shared/components/layout/brand-logo";
import { cn } from "@/shared/lib/utils";

import { isActive, visibleNav, type AdminNavGroup, type AdminNavItem } from "./admin-nav";
import { useLanguage } from "@/shared/i18n/use-language";
import { formatNumber } from "@/shared/i18n/translate";

/**
 * The admin navigation: a slim rail with one icon per area the admin's role
 * allows. Clicking an area opens its pages in a panel beside the rail, over
 * the page; picking a page, clicking outside or pressing Escape closes it.
 * An area with a single page opens that page directly. In the mobile menu
 * (`docked` off) the panel stays open beside the rail.
 */
export function AdminSidebar({
  docked = false,
  onNavigate,
}: {
  /** Docked beside the page: the panel opens only when an area is clicked. */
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
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  // The area holding the open page; the first one (the dashboard) otherwise.
  const current =
    nav.find((group) => group.items.some((item) => isActive(item, pathname))) ?? nav[0];
  // The area whose pages the panel shows; none means the panel is closed.
  const [openLabel, setOpenLabel] = useState<string | null>(null);
  const opened = nav.find((group) => group.label === openLabel);
  const shown = docked ? opened : (opened ?? current);

  // Close the panel after moving to another page.
  useEffect(() => setOpenLabel(null), [pathname]);

  // Docked, a click outside the sidebar or Escape closes the panel.
  useEffect(() => {
    if (!docked || !openLabel) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpenLabel(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenLabel(null);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [docked, openLabel]);

  const toggle = (group: AdminNavGroup) =>
    setOpenLabel((label) => (docked && label === group.label ? null : group.label));

  return (
    <div ref={rootRef} className="admin-sidebar relative flex h-full text-[var(--as-text)]">
      {/* The rail: one icon per area. */}
      <div className="flex w-14 shrink-0 flex-col items-center bg-[var(--as-rail)] py-3">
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
                  open={group === shown}
                  panelId={panelId}
                  count={groupCount(group)}
                  onToggle={() => toggle(group)}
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
              className="mt-2 grid h-10 w-10 place-items-center rounded-xl text-[var(--as-label)] transition-colors hover:bg-[var(--as-hover)] hover:text-[var(--as-fg)]"
            >
              <ArrowLeft className="h-[18px] w-[18px]" aria-hidden />
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right">{t("offer.marketplace")}</TooltipContent>
        </Tooltip>
      </div>

      {/* The chosen area's pages. */}
      {shown && (
        // Only the card shows: no column behind it. Docked, it floats over the page
        // beside the rail; the empty space around it lets clicks through to the page.
        <div
          id={panelId}
          className={cn(
            "flex min-w-0 items-center px-2.5",
            docked
              ? "pointer-events-none absolute inset-y-0 left-14 z-40 w-60 animate-in fade-in slide-in-from-left-2 duration-150"
              : "flex-1",
          )}
        >
          <nav
            aria-label={tx(shown.label)}
            className="admin-sidebar-scroll pointer-events-auto relative flex max-h-[calc(100%-1.5rem)] w-full flex-col overflow-y-auto rounded-2xl border border-t-border/70 bg-t-surface p-1.5 shadow-[0_12px_32px_-12px_rgb(15_36_23/0.35)]"
          >
            <div className="mb-1.5 flex items-center gap-2 border-b border-t-border/70 px-2 pb-2.5 pt-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-t-primary text-white">
                <shown.icon className="h-3.5 w-3.5" aria-hidden />
              </span>
              <p className="flex-1 truncate text-sm font-semibold text-t-ink">{tx(shown.label)}</p>
              {docked && (
                <button
                  type="button"
                  onClick={() => setOpenLabel(null)}
                  aria-label={t("common.close")}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-t-muted transition-colors hover:bg-t-bg hover:text-t-ink"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              )}
            </div>
            <ul className="space-y-0.5">
              {shown.items.map((item) => (
                <li key={item.to}>
                  <Entry
                    item={item}
                    active={isActive(item, pathname)}
                    count={countOf(item)}
                    onNavigate={() => {
                      setOpenLabel(null);
                      onNavigate?.();
                    }}
                  />
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
}

/**
 * An area's icon. With several pages it opens the area's panel; with one it
 * goes straight to that page. A dot shows when work is waiting.
 */
function RailIcon({
  group,
  active,
  open,
  panelId,
  count,
  onToggle,
  onNavigate,
}: {
  group: AdminNavGroup;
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
  const className = cn(
    "relative grid h-10 w-10 place-items-center rounded-xl transition-colors",
    active || open
      ? "bg-[var(--as-active)] text-[var(--as-active-fg)]"
      : "text-[var(--as-label)] hover:bg-[var(--as-hover)] hover:text-[var(--as-fg)]",
    active && "shadow-[inset_3px_0_0_var(--as-indicator)]",
  );
  const content = (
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
  const single = group.items.length === 1 ? group.items[0] : undefined;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {single ? (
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
        )}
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
        "group relative flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 text-sm transition-colors",
        active
          ? "bg-t-primary/10 font-semibold text-t-primary"
          : "text-t-ink/80 hover:bg-t-primary/[0.05] hover:text-t-ink",
      )}
    >
      {/* A dot that fills in for the open page, a quick "you are here". */}
      <span
        aria-hidden
        className={cn(
          "h-1.5 w-1.5 shrink-0 rounded-full transition-colors",
          active
            ? "bg-t-primary ring-4 ring-t-primary/15"
            : "bg-t-border group-hover:bg-t-primary/50",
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
