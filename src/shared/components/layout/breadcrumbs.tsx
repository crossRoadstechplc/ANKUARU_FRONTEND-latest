import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronRight, Home } from "lucide-react";

import type { MessageKey } from "@/shared/i18n/messages";
import { useLanguage } from "@/shared/i18n/use-language";
import { cn } from "@/shared/lib/utils";

export type Crumb = {
  label: string;
  /** A path in the app; the last crumb (the current page) has none. */
  to?: string;
  search?: Record<string, string>;
};

/** "Home › Section › Page": the trail back up from the current page. */
export function Breadcrumbs({
  items,
  className,
  tone = "default",
}: {
  /** The crumbs after Home; the last one is the current page. */
  items: Crumb[];
  className?: string | undefined;
  /** "dark" for use over a photo or dark band. */
  tone?: "default" | "dark";
}) {
  const { t } = useLanguage();
  const trail: Crumb[] = [{ label: t("nav.home"), to: "/" }, ...items];
  const linkClass =
    tone === "dark" ? "text-white/80 hover:text-white" : "text-t-muted hover:text-t-primary";
  return (
    <nav aria-label={t("crumb.label")} className={cn("text-sm", className)}>
      <ol className="flex flex-wrap items-center gap-1.5">
        {trail.map((crumb, index) => {
          const last = index === trail.length - 1;
          return (
            <li
              key={`${crumb.label}-${index}`}
              className="inline-flex min-w-0 items-center gap-1.5"
            >
              {index > 0 && (
                <ChevronRight
                  className={cn(
                    "h-3.5 w-3.5 shrink-0",
                    tone === "dark" ? "text-white/60" : "text-t-muted/70",
                  )}
                  aria-hidden
                />
              )}
              {last || !crumb.to ? (
                <span
                  aria-current={last ? "page" : undefined}
                  className={cn(
                    "max-w-[60vw] truncate font-medium sm:max-w-md",
                    tone === "dark" ? "text-white" : "text-t-ink/80",
                  )}
                >
                  {crumb.label}
                </span>
              ) : (
                // The trail is built from known app paths, so the loose `to` is safe here.
                <Link
                  to={crumb.to as "/"}
                  search={crumb.search as never}
                  className={cn("inline-flex items-center gap-1 transition-colors", linkClass)}
                >
                  {index === 0 && <Home className="h-3.5 w-3.5" aria-hidden />}
                  {crumb.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** What each path segment is called, and where its crumb links to. */
const SEGMENTS: Record<string, { key?: MessageKey; label?: string; to?: string }> = {
  explore: { key: "nav.market", to: "/explore/offers" },
  offers: { key: "crumb.offers", to: "/explore/offers" },
  auctions: { label: "Auctions" },
  news: { key: "nav.insights", to: "/news" },
  tenders: { key: "nav.tenders", to: "/tenders" },
  events: { key: "nav.events", to: "/events" },
  forex: { key: "nav.forex", to: "/forex" },
  resources: { key: "nav.resources", to: "/resources" },
  about: { key: "nav.about", to: "/about" },
  post: { key: "nav.post", to: "/post" },
  dashboard: { key: "crumb.dashboard", to: "/dashboard" },
  profile: { key: "header.profile" },
  iois: { label: "My listings" },
  inquiries: { label: "Inquiries" },
  "my-tenders": { label: "My tenders" },
  "my-events": { label: "My events" },
  saved: { label: "Saved" },
  alerts: { label: "Listing alerts" },
  new: { label: "New" },
  settings: { label: "Settings" },
  activity: { label: "Activity" },
  "post-listing": { key: "nav.post" },
};

/**
 * The trail for the current address, worked out from its path: known sections
 * by name, anything else (an id) as "Details". Used where a page has no richer trail.
 */
export function usePathCrumbs(): Crumb[] {
  const { t } = useLanguage();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const parts = pathname.split("/").filter(Boolean);
  const crumbs: Crumb[] = [];
  parts.forEach((part, index) => {
    const known = SEGMENTS[part];
    const path = `/${parts.slice(0, index + 1).join("/")}`;
    const label = known ? (known.key ? t(known.key) : (known.label ?? part)) : t("crumb.details");
    const to = known?.to ?? path;
    // "/explore/offers" would read "Marketplace › Offers", both to the same page: keep one.
    if (crumbs.at(-1)?.to === to) return;
    crumbs.push({ label, to });
  });
  return crumbs;
}

/** Breadcrumbs for the current address, in the page's content width. */
export function PathBreadcrumbs({ className }: { className?: string | undefined }) {
  const crumbs = usePathCrumbs();
  if (crumbs.length === 0) return null;
  return <Breadcrumbs items={crumbs} className={className} />;
}
