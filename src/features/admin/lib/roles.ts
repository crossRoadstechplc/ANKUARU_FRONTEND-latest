import { localized } from "@/shared/i18n/translate";

/**
 * Account roles, mirroring the API. Every account trades as a buyer, a seller
 * or both (a trader); staff accounts also hold one staff role for the admin
 * console. What each staff role may do comes from the API (/api/admin/access).
 */

export const STAFF_ROLES = [
  "moderator",
  "content_manager",
  "platform_admin",
  "super_admin",
] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
export type AccountRole = "user" | StaffRole;
export type TraderRole = "buyer" | "seller" | "both";

export type Permission =
  | "console.view"
  | "moderation.manage"
  | "kyc.review"
  | "content.manage"
  | "users.manage"
  | "catalog.manage"
  | "prices.manage"
  | "settings.manage"
  | "settings.sensitive"
  | "staff.manage";

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = localized({
  moderator: "Moderator",
  content_manager: "Content Manager",
  platform_admin: "Platform Admin",
  super_admin: "Super Admin",
});

export const STAFF_ROLE_DESCRIPTIONS: Record<StaffRole, string> = localized({
  moderator: "Reviews listings, inquiries and trader verification.",
  content_manager: "Publishes news and maintains exchange rates.",
  platform_admin: "Manages users, categories, marketplace settings and platform operations.",
  super_admin: "Controls administrator access, sensitive settings and all platform permissions.",
});

export const TRADER_ROLE_LABELS: Record<TraderRole, string> = localized({
  buyer: "Buyer",
  seller: "Seller",
  both: "Trader (buys & sells)",
});

export function isStaffRole(role: string | null | undefined): role is StaffRole {
  return (STAFF_ROLES as readonly string[]).includes(role ?? "");
}
