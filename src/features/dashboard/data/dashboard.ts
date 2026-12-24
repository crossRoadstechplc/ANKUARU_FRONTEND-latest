import { DEMO_DATA_ENABLED } from "@/shared/lib/demo-mode";
import type { PostIntent, PostStatus } from "@/features/marketplace/types/commodity";
import {
  demoAdminActivity,
  demoAdminInquiries,
  demoAdminListings,
  demoAdminUsers,
  demoUserActivity,
  demoUserIois,
} from "@/shared/data/demo";
import { dateFormat } from "@/shared/i18n/translate";

export type DashActivity = {
  id: string;
  kind:
    | "inquiry"
    | "view"
    | "reply"
    | "post"
    | "save"
    | "moderation"
    | "inquiry_update"
    | "alert_match"
    | "resource_access";
  title: string;
  detail: string;
  at: string;
  intent?: PostIntent;
  /** Someone else interacted with one of the trader's own listings. */
  onMyListing?: boolean;
};

export type UserIoiRow = {
  id: string;
  reference: string;
  intent: PostIntent;
  product: string;
  quantity: string;
  status: PostStatus | "Pending Review" | "Flagged" | "Rejected" | "Draft";
  inquiries: number;
  views: number;
  postedAt: string;
  /** Buy requests: live quotations and how many are new to the owner. */
  quotations?: number;
  newQuotations?: number;
  fulfillment?: "open" | "partially_fulfilled" | "fulfilled";
};

export type AdminUserRow = {
  id: string;
  name: string;
  role: "buyer" | "seller" | "both";
  verified: boolean;
  activeIois: number;
  lastActive: string;
  status: "Active" | "Pending" | "Suspended";
};

export type AdminListingRow = {
  id: string;
  reference: string;
  trader: string;
  intent: PostIntent;
  product: string;
  status: PostStatus | "Flagged" | "Pending Review" | "Rejected" | "Draft";
  postedAt: string;
};

export type AdminInquiryRow = {
  id: string;
  listingReference: string;
  from: string;
  to: string;
  subject: string;
  receivedAt: string;
  status: "New" | "In progress" | "Resolved";
};

/** Sample rows; signed-in traders see their own listings from the API. */
export const userIois: UserIoiRow[] = DEMO_DATA_ENABLED ? demoUserIois : [];

export const userActivity: DashActivity[] = DEMO_DATA_ENABLED ? demoUserActivity : [];

export const adminUsers: AdminUserRow[] = DEMO_DATA_ENABLED ? demoAdminUsers : [];

export const adminListings: AdminListingRow[] = DEMO_DATA_ENABLED ? demoAdminListings : [];

export const adminInquiries: AdminInquiryRow[] = DEMO_DATA_ENABLED ? demoAdminInquiries : [];

export const adminActivity: DashActivity[] = DEMO_DATA_ENABLED ? demoAdminActivity : [];

const activeAdminListings = adminListings.filter(
  (row) => row.status === "Active" || row.status === "Closing Soon",
);

export const adminKpis = {
  traders: adminUsers.length,
  activeIois: activeAdminListings.length,
  buyIois: activeAdminListings.filter((row) => row.intent === "buy").length,
  sellIois: activeAdminListings.filter((row) => row.intent === "sell").length,
  pendingVerify: adminUsers.filter((user) => user.status === "Pending").length,
  flagged: adminListings.filter((row) => row.status === "Flagged").length,
  inquiriesToday: adminInquiries.filter(
    (row) => Date.now() - new Date(row.receivedAt).getTime() < 24 * 60 * 60 * 1000,
  ).length,
};

export function formatDashDate(iso: string): string {
  try {
    return dateFormat({
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
