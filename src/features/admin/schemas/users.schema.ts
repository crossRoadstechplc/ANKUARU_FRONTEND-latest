import { z } from "zod";

import type { AdminUserFilters } from "@/features/admin/api/admin.api";
import { STAFF_ROLES } from "@/features/admin/lib/roles";
import { oneOf } from "@/shared/lib/validation";

/** User-list filters that survive reloads and links. */
const usersSearchSchema: z.ZodType<AdminUserFilters, z.ZodTypeDef, unknown> = z.object({
  q: z
    .string()
    .trim()
    .max(200)
    .optional()
    .catch(undefined)
    .transform((value) => value || undefined),
  account_role: oneOf(["user", "staff", ...STAFF_ROLES] as const, undefined),
  status: oneOf(["Active", "Pending", "Suspended"] as const, undefined),
  profile: oneOf(["unclaimed"] as const, undefined),
});

export const validateUsersSearch = (search: Record<string, unknown>): AdminUserFilters =>
  usersSearchSchema.parse(search);

/** "Add staff member": the email of an account that has already registered, and its role. */
export const addStaffSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Enter the account's email address.")
    .email("Enter a valid email address."),
  role: z.enum(STAFF_ROLES),
});

export type AddStaffValues = z.infer<typeof addStaffSchema>;

export const createTraderSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  display_name: z.string().trim().min(1, "Enter the trader's name.").max(100),
  password: z.string().min(12, "Use at least 12 characters.").max(1024),
  role: z.enum(["buyer", "seller", "both"]),
});

export type CreateTraderValues = z.infer<typeof createTraderSchema>;
