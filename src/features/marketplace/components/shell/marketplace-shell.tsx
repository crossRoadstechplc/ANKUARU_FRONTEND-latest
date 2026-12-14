import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

import {
  activeSection,
  MARKET_SECTIONS,
  STATUS_LABELS,
  type MarketSection,
} from "@/features/marketplace/config/market-sections";
import { PathBreadcrumbs } from "@/shared/components/layout/breadcrumbs";
import { SiteFooter } from "@/shared/components/layout/site-footer";
import { SiteHeader } from "@/shared/components/layout/site-header";
import { cn } from "@/shared/lib/utils";
import { useLanguage } from "@/shared/i18n/use-language";

/**
 * The frame every marketplace page shares: site header, the section bar,
 * the page, footer and the mobile tab bar. Pages render only their content.
 */
export function MarketplaceShell({
  children,
  sectionBar = false,
  breadcrumbs = true,
}: {
  children: ReactNode;
  /** The Marketplace / Auctions / Insights tab row under the header. */
  sectionBar?: boolean;
  /** A trail worked out from the address; off for pages that draw a richer one. */
  breadcrumbs?: boolean;
}) {
  return (
    <div className="theme-digital min-h-dvh overflow-x-clip bg-t-bg font-sans text-t-ink">
      <SiteHeader variant="marketplace" />
      {sectionBar && <SectionBar />}
      {breadcrumbs && <PathBreadcrumbs className="page-container pt-5" />}
      {children}
      <SiteFooter />
    </div>
  );
}

/** The marketplace's sections as a tab row, with preview and planned ones marked. */
export function SectionBar({ className }: { className?: string }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const current = activeSection(pathname);
  const { t } = useLanguage();
  return (
    <nav aria-label={t("section.label")} className="border-b border-t-border/70 bg-t-surface">
      <ul className={cn("page-container flex gap-1 overflow-x-auto ank-rail", className)}>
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
  const { t } = useLanguage();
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
      {t(STATUS_LABELS[section.status])}
    </span>
  );
  const content = (
    <>
      <Icon className="h-4 w-4" aria-hidden />
      {t(section.label)}
      {badge}
    </>
  );
  const base =
    "inline-flex h-12 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors";

  if (!section.to) {
    return (
      <span
        aria-disabled
        title={t(section.description)}
        className={cn(base, "cursor-not-allowed border-transparent text-t-muted/70")}
      >
        {content}
      </span>
    );
  }
  return (
    <Link
      to={section.to}
      title={t(section.description)}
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
