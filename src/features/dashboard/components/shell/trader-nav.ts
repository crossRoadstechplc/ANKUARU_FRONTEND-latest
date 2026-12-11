import {
  Activity,
  BellRing,
  Bookmark,
  CalendarDays,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Settings,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export type TraderNavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
};

export const TRADER_NAV: { label: string; items: TraderNavItem[] }[] = [
  {
    label: "Trading",
    items: [
      { to: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
      { to: "/dashboard/iois", label: "My listings", icon: ClipboardList },
      { to: "/dashboard/inquiries", label: "Inquiries", icon: MessageSquare },
      { to: "/dashboard/my-tenders", label: "My tenders", icon: FileText },
      { to: "/dashboard/my-events", label: "My events", icon: CalendarDays },
      { to: "/dashboard/saved", label: "Saved", icon: Bookmark },
      { to: "/dashboard/alerts", label: "Listing alerts", icon: BellRing },
      { to: "/dashboard/announcements", label: "Announcements", icon: Megaphone },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/dashboard/profile", label: "Profile", icon: UserRound },
      { to: "/dashboard/settings", label: "Settings", icon: Settings },
      { to: "/dashboard/activity", label: "Activity", icon: Activity },
    ],
  },
];

export function isActive(item: TraderNavItem, pathname: string) {
  const path = pathname.replace(/\/$/, "") || "/";
  return item.exact ? path === item.to : path === item.to || path.startsWith(`${item.to}/`);
}

export function currentPage(pathname: string) {
  for (const group of TRADER_NAV) {
    const item = group.items.find((candidate) => isActive(candidate, pathname));
    if (item) return item;
  }
  return null;
}
