import {
  ArrowLeftRight,
  BarChart3,
  Calculator,
  FilePlus2,
  Fuel,
  PackagePlus,
  Tag,
  Handshake,
  LayoutDashboard,
  MessagesSquare,
  Newspaper,
  Package,
  Settings,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";

import { COMMODITY_SECTIONS } from "@/features/admin/lib/analytics";
import type { Permission } from "@/features/admin/lib/roles";

export type AdminNavItem = {
  label: string;
  to: string;
  /** Only this exact path, not the pages below it. */
  exact?: boolean;
  /** Other paths that count as this page, e.g. a related screen. */
  also?: string[];
  /** Needed to see and open the page. */
  permission: Permission;
  /** Still on sample data in the browser, not yet the API. */
  demo?: boolean;
  /** A count of work waiting here, shown as a badge in the menu. */
  badge?: NavBadge;
};

export type NavBadge = "kyc" | "approvals" | "offers" | "inquiries" | "messages" | "resources";

export type AdminNavGroup = {
  label: string;
  /** The menu header this section sits under, e.g. "Marketplace". */
  heading: string;
  icon: LucideIcon;
  items: AdminNavItem[];
  /** Left out of the sidebar (still reachable from search and the dashboard). */
  hidden?: boolean;
};

const analytics = (label: string, slug: string): AdminNavItem => ({
  label,
  to: `/admin/analytics/${slug}`,
  permission: "console.view",
});

/**
 * The admin console's sections and their pages, in menu order. Items marked
 * `demo` run on sample data until they are connected to the API.
 */
export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: "Overview",
    heading: "Overview",
    icon: LayoutDashboard,
    items: [
      {
        label: "Dashboard",
        to: "/admin",
        exact: true,
        permission: "console.view",
      },
    ],
  },
  {
    label: "Analytics",
    heading: "Overview",
    icon: BarChart3,
    items: [
      {
        label: "Market overview",
        to: "/admin/analytics",
        exact: true,
        permission: "console.view",
      },
      ...COMMODITY_SECTIONS.map((section) => analytics(section.label, section.slug)),
      {
        label: "Users & news",
        to: "/admin/analytics/users-news",
        permission: "console.view",
      },
    ],
  },
  {
    label: "Listings",
    heading: "Marketplace",
    icon: Handshake,
    items: [
      {
        label: "Sell offers",
        to: "/admin/offers",
        exact: true,
        badge: "offers",
        permission: "moderation.manage",
      },
      {
        label: "Buy requests",
        to: "/admin/offers/inquiries",
        badge: "inquiries",
        permission: "moderation.manage",
      },
      {
        label: "Review listings",
        to: "/admin/moderation",
        also: ["/admin/listings"],
        badge: "approvals",
        permission: "moderation.manage",
      },
    ],
  },
  {
    label: "Contacts",
    heading: "Marketplace",
    icon: MessagesSquare,
    items: [
      {
        label: "Trader interactions",
        to: "/admin/interactions",
        permission: "moderation.manage",
      },
      {
        label: "Quotations and orders",
        to: "/admin/deals",
        permission: "moderation.manage",
      },
      {
        label: "Announcements",
        to: "/admin/announcements",
        permission: "content.manage",
      },
      {
        label: "Contact messages",
        to: "/admin/messages",
        badge: "messages",
        permission: "users.manage",
      },
    ],
  },
  {
    label: "Catalog",
    heading: "Marketplace",
    icon: Package,
    items: [
      {
        label: "Products",
        to: "/admin/products",
        exact: true,
        permission: "catalog.manage",
      },
      {
        label: "Product attributes",
        to: "/admin/products/properties",
        permission: "catalog.manage",
      },
      {
        label: "Attribute values",
        to: "/admin/products/values",
        permission: "catalog.manage",
      },
      {
        label: "Reference prices",
        to: "/admin/products/prices",
        permission: "catalog.manage",
      },
    ],
  },
  {
    label: "Market trends",
    heading: "Marketplace",
    hidden: true,
    icon: TrendingUp,
    items: [
      {
        label: "Value calculator",
        to: "/admin/trends/calculator",
        permission: "console.view",
        demo: true,
      },
      {
        label: "Offers vs market",
        to: "/admin/trends/offers",
        permission: "console.view",
        demo: true,
      },
      {
        label: "Price history",
        to: "/admin/trends/value",
        permission: "console.view",
        demo: true,
      },
      {
        label: "Listing views",
        to: "/admin/trends/views",
        permission: "console.view",
        demo: true,
      },
      {
        label: "Posting activity",
        to: "/admin/trends/posts",
        permission: "console.view",
        demo: true,
      },
      {
        label: "Reports (planned)",
        to: "/admin/trends/reports",
        permission: "console.view",
        demo: true,
      },
    ],
  },
  {
    label: "Content & rates",
    heading: "Content",
    icon: Newspaper,
    items: [
      {
        label: "News posts",
        to: "/admin/content",
        exact: true,
        permission: "content.manage",
      },
      {
        label: "Tenders",
        to: "/admin/content/tenders",
        permission: "content.manage",
      },
      {
        label: "Events",
        to: "/admin/content/events",
        permission: "content.manage",
      },
      {
        label: "Exchange rates",
        to: "/admin/content/rates",
        permission: "content.manage",
      },
      {
        label: "Consumer prices",
        to: "/admin/consumer-prices",
        permission: "prices.manage",
      },
      {
        label: "Resources",
        to: "/admin/content/resources",
        exact: true,
        permission: "content.manage",
      },
      {
        label: "Access requests",
        to: "/admin/content/resources/requests",
        badge: "resources",
        permission: "content.manage",
      },
      {
        label: "Post statistics",
        to: "/admin/content/statistics",
        permission: "content.manage",
      },
    ],
  },
  {
    label: "People & access",
    heading: "People",
    icon: Users,
    items: [
      {
        label: "Users",
        to: "/admin/users",
        exact: true,
        permission: "users.manage",
      },
      {
        label: "Unclaimed profiles",
        to: "/admin/users/unclaimed",
        exact: true,
        permission: "users.manage",
      },
      {
        label: "KYC",
        to: "/admin/verification",
        badge: "kyc",
        permission: "kyc.review",
      },
      {
        label: "Roles & permissions",
        to: "/admin/roles",
        permission: "staff.manage",
      },
      {
        label: "Activity log",
        to: "/admin/activity",
        permission: "staff.manage",
      },
    ],
  },
  {
    label: "Settings",
    heading: "System",
    icon: Settings,
    items: [
      {
        label: "Settings",
        to: "/admin/settings",
        permission: "settings.manage",
      },
      {
        label: "Alerts",
        to: "/admin/alerts",
        permission: "settings.manage",
      },
    ],
  },
];

/**
 * The sections `permissions` allow, without empty groups. Pages still on sample
 * data stay out of the menu and search until they show real figures.
 */
export function visibleNav(permissions: readonly Permission[]): AdminNavGroup[] {
  return ADMIN_NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.demo && permissions.includes(item.permission)),
  })).filter((group) => group.items.length > 0);
}

const matches = (path: string, to: string, exact: boolean) =>
  exact ? path === to : path === to || path.startsWith(`${to}/`);

export function isActive(item: AdminNavItem, pathname: string) {
  const path = pathname.replace(/\/$/, "") || "/";
  return (
    matches(path, item.to, item.exact ?? false) ||
    (item.also ?? []).some((other) => matches(path, other, false))
  );
}

/** The nav group and item for the current page, for the title and breadcrumb. */
export function currentNav(pathname: string) {
  // The most specific match wins: /admin/content/rates over /admin/content.
  let best: { group: AdminNavGroup; item: AdminNavItem } | null = null;
  for (const group of ADMIN_NAV)
    for (const item of group.items)
      if (isActive(item, pathname) && (!best || item.to.length > best.item.to.length))
        best = { group, item };
  return best;
}

/** Admin pages outside the menu, and the permission each needs. */
const OTHER_PAGES: { to: string; permission: Permission }[] = [
  { to: "/admin/listings", permission: "moderation.manage" },
  { to: "/admin/inquiries", permission: "moderation.manage" },
];

/** The permission the admin page at `pathname` needs, if any. */
export function requiredPermission(pathname: string): Permission | undefined {
  const page = currentNav(pathname)?.item;
  if (page) return page.permission;
  const path = pathname.replace(/\/$/, "");
  return OTHER_PAGES.find(({ to }) => path === to || path.startsWith(`${to}/`))?.permission;
}

/** A page by its exact path, with its section. */
export function findNavItem(path: string) {
  for (const group of ADMIN_NAV)
    for (const item of group.items) if (item.to === path) return { group, item };
  return null;
}

export type QuickAction = { label: string; to: string; icon: LucideIcon; permission: Permission };

/** Frequent tasks, offered on the dashboard and in the ⌘K menu. */
export const QUICK_ACTIONS: QuickAction[] = [
  {
    label: "Add sell offer",
    to: "/admin/offers",
    icon: Handshake,
    permission: "moderation.manage",
  },
  {
    label: "Add buy request",
    to: "/admin/offers/inquiries",
    icon: Handshake,
    permission: "moderation.manage",
  },
  { label: "Add product", to: "/admin/products", icon: PackagePlus, permission: "catalog.manage" },
  { label: "Record price", to: "/admin/products/prices", icon: Tag, permission: "catalog.manage" },
  { label: "New post", to: "/admin/content", icon: FilePlus2, permission: "content.manage" },
  {
    label: "Enter consumer prices",
    to: "/admin/consumer-prices",
    icon: Fuel,
    permission: "prices.manage",
  },
  {
    label: "Add exchange rate",
    to: "/admin/content/rates",
    icon: ArrowLeftRight,
    permission: "content.manage",
  },
  {
    label: "Value calculator",
    to: "/admin/trends/calculator",
    icon: Calculator,
    permission: "console.view",
  },
];
