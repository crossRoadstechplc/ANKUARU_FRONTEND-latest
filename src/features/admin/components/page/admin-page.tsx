import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight, Maximize2, Minimize2, Minus, Plus } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { btnIcon } from "@/features/admin/components/page/buttons";
import { currentNav } from "@/features/admin/components/shell/admin-nav";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";
import { formatNumber } from "@/shared/i18n/translate";
import { useLanguage } from "@/shared/i18n/use-language";
import { translateTitle } from "@/shared/i18n/use-translated-title";

/**
 * The content header: the page title, description and actions. The breadcrumb
 * sits in the top bar.
 */
export function AdminPageHeader({
  title,
  heading: headingOverride,
  description,
  actions,
  count,
}: {
  title: string;
  /** Shown instead of the page name, e.g. a greeting. */
  heading?: string;
  /** A total shown as a badge beside the title, e.g. the number of products. */
  count?: number | undefined;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  const { language, tx } = useLanguage();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const page = currentNav(pathname);
  const heading = headingOverride ?? page?.item.label ?? title.split(" · ").at(-1) ?? title;
  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2.5 font-display text-2xl font-semibold tracking-tight text-t-ink">
            <span className="sr-only">{title !== heading ? `${translateTitle(title, language)}: ` : ""}</span>
            {tx(heading)}
            {count !== undefined && (
              <span className="rounded-full bg-t-primary/10 px-2.5 py-0.5 text-sm font-semibold tabular-nums text-t-primary">
                {formatNumber(count)}
              </span>
            )}
          </h1>
          {description && <p className="mt-1 text-sm leading-5 text-t-muted">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

const surface =
  "rounded-xl border border-t-border bg-t-surface shadow-[0_1px_3px_rgb(28_38_32/0.05)]";

/**
 * A titled section of an admin page, with collapse and maximize tools.
 * `flush` lets tables run edge to edge.
 */
export function AdminCard({
  title,
  description,
  action,
  flush = false,
  tools: showTools = true,
  className,
  children,
}: {
  title: string;
  description?: string | undefined;
  action?: ReactNode;
  flush?: boolean;
  /** Collapse and maximize buttons; turn off for small cards. */
  tools?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const tools = useCardTools(title);
  return (
    <>
      {tools.backdrop}
      <section
        className={cn(
          "group/card flex min-w-0 flex-col overflow-hidden",
          surface,
          tools.className,
          !tools.maximized && className,
        )}
      >
        <header className="flex min-h-12 items-center justify-between gap-4 px-5 pb-1 pt-4">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-t-ink">{title}</h2>
            {description && <p className="mt-0.5 text-xs leading-4 text-t-muted">{description}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {action}
            {showTools && tools.buttons}
          </div>
        </header>
        {!tools.collapsed && (
          <div className={cn("flex-1", !flush && "px-5 pb-5 pt-2")}>{children}</div>
        )}
      </section>
    </>
  );
}

/**
 * Collapse and maximize for a card: the buttons, the card's extra classes, and
 * the backdrop behind a maximized card. Escape restores a maximized card.
 */
export function useCardTools(title: string) {
  const { t, tx } = useLanguage();
  const [collapsed, setCollapsed] = useState(false);
  const [maximized, setMaximized] = useState(false);
  useEffect(() => {
    if (!maximized) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMaximized(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [maximized]);
  // On devices with a mouse, the tools appear when the card is hovered or focused.
  const tool = maximized
    ? btnIcon
    : `${btnIcon} [@media(hover:hover)]:opacity-0 group-hover/card:opacity-100 group-focus-within/card:opacity-100 focus-visible:opacity-100`;
  return {
    collapsed,
    maximized,
    className: maximized ? "fixed inset-3 z-50 overflow-auto shadow-2xl sm:inset-8" : "",
    backdrop: maximized ? (
      <div
        className="fixed inset-0 z-40 bg-black/40"
        aria-hidden
        onClick={() => setMaximized(false)}
      />
    ) : null,
    buttons: (
      <>
        {!maximized && (
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-expanded={!collapsed}
            aria-label={t(collapsed ? "adm.expandNamed" : "adm.collapseNamed", { name: tx(title) })}
            title={collapsed ? t("adm.expand") : t("adm.collapse")}
            className={tool}
          >
            {collapsed ? (
              <Plus className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <Minus className="h-3.5 w-3.5" aria-hidden />
            )}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setMaximized((value) => !value);
            setCollapsed(false);
          }}
          aria-pressed={maximized}
          aria-label={t(maximized ? "adm.restoreNamed" : "adm.maximizeNamed", { name: tx(title) })}
          title={maximized ? t("adm.restoreEsc") : t("adm.maximize")}
          className={tool}
        >
          {maximized ? (
            <Minimize2 className="h-3.5 w-3.5" aria-hidden />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" aria-hidden />
          )}
        </button>
      </>
    ),
  };
}

/**
 * One headline number as a quiet tile: label, number and a short hint. With
 * `link`, the whole tile goes to the page where that number can be acted on.
 */
export function StatCard({
  label,
  value,
  hint,
  link,
}: {
  label: string;
  value: number | string | undefined;
  hint?: string;
  link?: { to: string; search?: Record<string, string> };
}) {
  const { t, tx } = useLanguage();
  const body = (
    <div className="px-4 py-3">
      <p className="flex items-center justify-between gap-2 text-[13px] text-t-muted">
        <span className="truncate">{tx(label)}</span>
        {link && (
          <ArrowUpRight
            className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
            aria-hidden
          />
        )}
      </p>
      {value === undefined ? (
        <Skeleton className="mt-1 h-7 w-14" />
      ) : (
        <p className="mt-0.5 font-display text-xl font-bold tabular-nums leading-7 tracking-tight text-t-ink">
          {typeof value === "number" ? formatNumber(value) : value}
        </p>
      )}
      <p className="mt-0.5 truncate text-xs text-t-muted">{hint ?? t("adm.currentTotal")}</p>
    </div>
  );

  const tile = cn("block transition-colors", surface);
  if (!link) return <div className={tile}>{body}</div>;
  return (
    <Link
      to={link.to}
      search={link.search ?? {}}
      className={cn(
        tile,
        "group hover:border-t-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-t-primary",
      )}
    >
      {body}
    </Link>
  );
}

const STATUS_TONES: Record<string, string> = {
  Active: "bg-[#DCFCE7] text-[#166534] ring-[#166534]/20",
  "Closing Soon": "bg-[#FEF3C7] text-[#92400E] ring-[#92400E]/20",
  "Pending Review": "bg-[#FEF3C7] text-[#92400E] ring-[#92400E]/20",
  Pending: "bg-[#FEF3C7] text-[#92400E] ring-[#92400E]/20",
  Flagged: "bg-[#FEE2E2] text-[#991B1B] ring-[#991B1B]/20",
  Rejected: "bg-[#FEE2E2] text-[#991B1B] ring-[#991B1B]/20",
  Suspended: "bg-[#FEE2E2] text-[#991B1B] ring-[#991B1B]/20",
  Draft: "bg-[#DBEAFE] text-[#1E40AF] ring-[#1E40AF]/20",
};

/** A listing or account status, colored consistently across the console. */
export function StatusBadge({ status }: { status: string }) {
  const { tx } = useLanguage();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
        STATUS_TONES[status] ?? "bg-t-bg text-t-muted ring-t-border",
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {tx(status)}
    </span>
  );
}
