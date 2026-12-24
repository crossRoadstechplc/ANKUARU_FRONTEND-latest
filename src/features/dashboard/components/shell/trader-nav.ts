import {
  Activity,
  BellRing,
  Bookmark,
  CalendarDays,
  ClipboardList,
  FileSignature,
  FileText,
  KeyRound,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  PackageCheck,
  Settings,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import type { MessageKey } from "@/shared/i18n/use-language";

export type TraderNavItem = {
  to: string;
  label: MessageKey;
  icon: LucideIcon;
  exact?: boolean;
};

export const TRADER_NAV: { label: MessageKey; items: TraderNavItem[] }[] = [
  {
    label: "dash.nav.trading",
    items: [
      { to: "/dashboard", label: "dash.nav.overview", icon: LayoutDashboard, exact: true },
      { to: "/dashboard/iois", label: "dash.nav.myListings", icon: ClipboardList },
      { to: "/dashboard/inquiries", label: "dash.nav.messages", icon: MessageSquare },
      { to: "/dashboard/quotations", label: "dash.nav.quotations", icon: FileSignature },
      { to: "/dashboard/orders", label: "dash.nav.orders", icon: PackageCheck },
      { to: "/dashboard/my-tenders", label: "dash.nav.myTenders", icon: FileText },
      { to: "/dashboard/my-events", label: "dash.nav.myEvents", icon: CalendarDays },
      { to: "/dashboard/my-resources", label: "dash.nav.myResources", icon: KeyRound },
      { to: "/dashboard/saved", label: "dash.nav.saved", icon: Bookmark },
      { to: "/dashboard/alerts", label: "dash.nav.alerts", icon: BellRing },
      { to: "/dashboard/announcements", label: "dash.nav.announcements", icon: Megaphone },
    ],
  },
  {
    label: "dash.nav.account",
    items: [
      { to: "/dashboard/profile", label: "dash.nav.profile", icon: UserRound },
      { to: "/dashboard/settings", label: "dash.nav.settings", icon: Settings },
      { to: "/dashboard/activity", label: "dash.nav.activity", icon: Activity },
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
