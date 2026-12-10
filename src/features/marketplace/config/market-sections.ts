import {
  CalendarDays,
  FileText,
  Gavel,
  LayoutGrid,
  Newspaper,
  Store,
  type LucideIcon,
} from "lucide-react";

/**
 * How far along a marketplace section is:
 * - `live`: real data from the API.
 * - `preview`: usable, on sample data saved in this browser.
 * - `planned`: announced in the navigation, not open yet.
 */
export type SectionStatus = "live" | "preview" | "planned";

export type MarketSection = {
  id: "market" | "auctions" | "insights" | "suppliers" | "tenders" | "events";
  label: string;
  /** One line for menus and the homepage. */
  description: string;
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
    label: "Marketplace",
    description: "Sell offers and buy requests from verified traders",
    icon: LayoutGrid,
    to: "/explore/offers",
    match: ["/explore/offers"],
    status: "live",
  },
  {
    id: "auctions",
    label: "Auctions",
    description: "Timed bidding on commodity lots",
    icon: Gavel,
    // No page yet: shown as a disabled tab until auctions launch.
    match: ["/explore/auctions"],
    status: "preview",
  },
  {
    id: "insights",
    label: "Insights",
    description: "Market news, prices and analysis",
    icon: Newspaper,
    to: "/news",
    match: ["/news"],
    status: "live",
  },
  {
    id: "tenders",
    label: "Tenders",
    description: "Open procurement opportunities across the market",
    icon: FileText,
    to: "/tenders",
    match: ["/tenders"],
    status: "preview",
  },
  {
    id: "events",
    label: "Events",
    description: "Trade forums, expos and industry events",
    icon: CalendarDays,
    to: "/events",
    match: ["/events"],
    status: "preview",
  },
  {
    id: "suppliers",
    label: "Suppliers",
    description: "A directory of verified suppliers and cooperatives",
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

export const STATUS_LABELS: Record<Exclude<SectionStatus, "live">, string> = {
  preview: "Preview",
  planned: "Soon",
};
