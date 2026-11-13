import {
  ArrowLeftRight,
  BarChart3,
  Calculator,
  FilePlus2,
  PackagePlus,
  Tag,
  Handshake,
  LayoutDashboard,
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
  description: string;
  /** Needed to see and open the page. */
  permission: Permission;
  /** Still on sample data in the browser, not yet the API. */
  demo?: boolean;
  /** A count of work waiting here, shown as a badge in the menu. */
  badge?: NavBadge;
};

export type NavBadge = "kyc" | "approvals" | "offers" | "inquiries";

export type AdminNavGroup = {
  label: string;
  /** The menu header this section sits under, e.g. "Marketplace". */
  heading: string;
  icon: LucideIcon;
  items: AdminNavItem[];
};

const analytics = (label: string, slug: string): AdminNavItem => ({
  label,
  to: `/admin/analytics/${slug}`,
  description: `${label} offers, inquiries and prices`,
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
        description: "Work waiting for review and account figures",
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
        description: "Marketplace activity across every commodity",
        permission: "console.view",
      },
      ...COMMODITY_SECTIONS.map((section) => analytics(section.label, section.slug)),
      {
        label: "Users & news",
        to: "/admin/analytics/users-news",
        description: "Sign-ups, verification and news readership",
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
        description: "Sell offers, with status changes; add one on the page",
        badge: "offers",
        permission: "moderation.manage",
      },
      {
        label: "Buy requests",
        to: "/admin/offers/inquiries",
        description: "Buy requests, with status changes; add one on the page",
        badge: "inquiries",
        permission: "moderation.manage",
      },
      {
        label: "Review listings",
        to: "/admin/moderation",
        also: ["/admin/listings"],
        description: "Approve or reject traders' posts before they go live",
        badge: "approvals",
        permission: "moderation.manage",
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
        description: "Products traders can list, per commodity",
        permission: "catalog.manage",
      },
      {
        label: "Product attributes",
        to: "/admin/products/properties",
        description: "Attributes such as grade, origin or size",
        permission: "catalog.manage",
      },
      {
        label: "Attribute values",
        to: "/admin/products/values",
        description: "The choices each property offers",
        permission: "catalog.manage",
      },
      {
        label: "Reference prices",
        to: "/admin/products/prices",
        description: "Reference market prices per product",
        permission: "catalog.manage",
      },
    ],
  },
  {
    label: "Market trends",
    heading: "Marketplace",
    icon: TrendingUp,
    items: [
      {
        label: "Value calculator",
        to: "/admin/trends/calculator",
        description: "Estimate a lot's value from market and offer prices",
        permission: "console.view",
        demo: true,
      },
      {
        label: "Offers vs market",
        to: "/admin/trends/offers",
        description: "Offers compared with the market price",
        permission: "console.view",
        demo: true,
      },
      {
        label: "Price history",
        to: "/admin/trends/value",
        description: "Market prices over time",
        permission: "console.view",
        demo: true,
      },
      {
        label: "Listing views",
        to: "/admin/trends/views",
        description: "How often offers are viewed",
        permission: "console.view",
        demo: true,
      },
      {
        label: "Posting activity",
        to: "/admin/trends/posts",
        description: "Offers and inquiries posted over time",
        permission: "console.view",
        demo: true,
      },
      {
        label: "Reports (planned)",
        to: "/admin/trends/reports",
        description: "Planned Power BI reports",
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
        description: "Marketplace news; add, preview and publish posts",
        permission: "content.manage",
      },
      {
        label: "Tenders",
        to: "/admin/content/tenders",
        description: "Procurement notices; add, preview and publish tenders",
        permission: "content.manage",
      },
      {
        label: "Events",
        to: "/admin/content/events",
        description: "Trade forums and expos; add, preview and publish events",
        permission: "content.manage",
      },
      {
        label: "Exchange rates",
        to: "/admin/content/rates",
        description: "Record currency exchange rates",
        permission: "content.manage",
      },
      {
        label: "Resources",
        to: "/admin/content/resources",
        description: "Guides, reports and regulations for traders",
        permission: "content.manage",
      },
      {
        label: "Post statistics",
        to: "/admin/content/statistics",
        description: "Views, readers and shares per post",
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
        description: "Accounts, verification and suspensions",
        permission: "users.manage",
      },
      {
        label: "Unclaimed profiles",
        to: "/admin/users/unclaimed",
        exact: true,
        description: "Imported trader profiles waiting for a phone-verified claim",
        permission: "users.manage",
      },
      {
        label: "KYC",
        to: "/admin/verification",
        description: "Review trader verification requests",
        badge: "kyc",
        permission: "kyc.review",
      },
      {
        label: "Roles & permissions",
        to: "/admin/roles",
        description: "Staff roles and what each may do",
        permission: "staff.manage",
      },
      {
        label: "Activity log",
        to: "/admin/activity",
        description: "Who on the staff did what, and when",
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
        description: "Marketplace and notification settings",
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
