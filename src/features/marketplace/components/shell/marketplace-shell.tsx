import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

import {
  activeSection,
  MARKET_SECTIONS,
  STATUS_LABELS,
  type MarketSection,
} from "@/features/marketplace/config/market-sections";
import { SiteFooter } from "@/shared/components/layout/site-footer";
import { SiteHeader } from "@/shared/components/layout/site-header";
import { cn } from "@/shared/lib/utils";

/**
 * The frame every marketplace page shares: site header, the section bar,
 * the page, footer and the mobile tab bar. Pages render only their content.
 */
export function MarketplaceShell({
  children,
  width = "wide",
  sectionBar = false,
}: {
  children: ReactNode;
  /** The Marketplace / Auctions / Insights tab row under the header. */
  sectionBar?: boolean;
  /** `wide` for browsing grids, `narrow` for reading pages. */
  width?: "wide" | "narrow";
}) {
  const container = width === "wide" ? "max-w-[1600px] lg:px-10" : "max-w-7xl";
  return (
    <div className="theme-digital min-h-dvh overflow-x-clip bg-t-bg font-sans text-t-ink">
      <SiteHeader containerClassName={container} variant="marketplace" />
      {sectionBar && <SectionBar className={container} />}
      {children}
      <SiteFooter containerClassName={container} />
    </div>
  );
}

/** The marketplace's sections as a tab row, with preview and planned ones marked. */
export function SectionBar({ className }: { className?: string }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const current = activeSection(pathname);
  return (
    <nav aria-label="Marketplace sections" className="border-b border-t-border/70 bg-t-surface">
      <ul className={cn("mx-auto flex gap-1 overflow-x-auto px-4 sm:px-6 ank-rail", className)}>
        {MARKET_SECTIONS.map((section) => (
          <li key={section.id} className="shrink-0">
            <SectionTab section={section} active={section.id === current?.id} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

function SectionTab({ section, active }: { section: MarketSection; active: boolean }) {
  const Icon = section.icon;
  const badge = section.status !== "live" && (
    <span
      className={cn(
        "rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide",
        section.status === "preview"
          ? "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200"
          : "bg-t-bg text-t-muted",
      )}
    >
      {STATUS_LABELS[section.status]}
    </span>
  );
  const content = (
    <>
      <Icon className="h-4 w-4" aria-hidden />
      {section.label}
      {badge}
    </>
  );
  const base =
    "inline-flex h-12 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors";

  if (!section.to) {
    return (
      <span
        aria-disabled
        title={section.description}
        className={cn(base, "cursor-not-allowed border-transparent text-t-muted/70")}
      >
        {content}
      </span>
    );
  }
  return (
    <Link
      to={section.to}
      title={section.description}
      aria-current={active ? "page" : undefined}
      className={cn(
        base,
        active
          ? "border-t-primary font-semibold text-t-primary"
          : "border-transparent text-t-muted hover:text-t-ink",
      )}
    >
      {content}
    </Link>
  );
}
