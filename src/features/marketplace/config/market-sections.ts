import {
  CalendarDays,
  FileText,
  Gavel,
  LayoutGrid,
  Newspaper,
  Store,
  type LucideIcon,
} from "lucide-react";

import type { MessageKey } from "@/shared/i18n/use-language";

/**
 * How far along a marketplace section is:
 * - `live`: real data from the API.
 * - `preview`: usable, on sample data saved in this browser.
 * - `planned`: announced in the navigation, not open yet.
 */
export type SectionStatus = "live" | "preview" | "planned";

export type MarketSection = {
  id: "market" | "auctions" | "insights" | "suppliers" | "tenders" | "events";
  /** Message key of the section's name. */
  label: MessageKey;
  /** Message key of one line for menus and the homepage. */
  description: MessageKey;
  icon: LucideIcon;
  /** Where the section starts. Planned sections have none yet. */
  to?: "/explore/offers" | "/news" | "/tenders" | "/events";
  /** Paths that belong to the section, for highlighting it. */
  match: string[];
  status: SectionStatus;
};

/**
 * Every section of the marketplace, in menu order. The header, mobile menu,
 * mobile tab bar and section bar all read this list, so adding a section
 * (e.g. contracts or logistics) is one entry here plus its routes.
 */
export const MARKET_SECTIONS: MarketSection[] = [
  {
    id: "market",
    label: "nav.market",
    description: "section.marketText",
    icon: LayoutGrid,
    to: "/explore/offers",
    match: ["/explore/offers"],
    status: "live",
  },
  {
    id: "auctions",
    label: "crumb.auctions",
    description: "section.auctionsText",
    icon: Gavel,
    // No page yet: shown as a disabled tab until auctions launch.
    match: ["/explore/auctions"],
    status: "preview",
  },
  {
    id: "insights",
    label: "nav.insights",
    description: "section.insightsText",
    icon: Newspaper,
    to: "/news",
    match: ["/news"],
    status: "live",
  },
  {
    id: "tenders",
    label: "nav.tenders",
    description: "section.tendersText",
    icon: FileText,
    to: "/tenders",
    match: ["/tenders"],
    status: "preview",
  },
  {
    id: "events",
    label: "nav.events",
    description: "section.eventsText",
    icon: CalendarDays,
    to: "/events",
    match: ["/events"],
    status: "preview",
  },
  {
    id: "suppliers",
    label: "section.suppliers",
    description: "section.suppliersText",
    icon: Store,
    match: ["/explore/suppliers"],
    status: "planned",
  },
];

export function activeSection(pathname: string) {
  const path = pathname.replace(/\/$/, "") || "/";
  return MARKET_SECTIONS.find((section) =>
    section.match.some((prefix) => path === prefix || path.startsWith(`${prefix}/`)),
  );
}

export const STATUS_LABELS: Record<Exclude<SectionStatus, "live">, MessageKey> = {
  preview: "section.preview",
  planned: "section.soon",
};
