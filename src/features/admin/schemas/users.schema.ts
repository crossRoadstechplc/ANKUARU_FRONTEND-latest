import { z } from "zod";

import type { AdminUserFilters } from "@/features/admin/api/admin.api";
import { STAFF_ROLES } from "@/features/admin/lib/roles";
import { phonePattern } from "@/features/auth/schemas/auth.schema";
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

/** "Register user": a phone-only trader, who then signs in with an SMS code and sets a PIN. */
export const createTraderSchema = z.object({
  phone: z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s().-]/g, ""))
    .pipe(z.string().regex(phonePattern, "Enter a valid mobile number.")),
  display_name: z.string().trim().min(1, "Enter the trader's name.").max(100),
  city: z
    .string()
    .trim()
    .max(100)
    .transform((value) => value || undefined),
  role: z.enum(["buyer", "seller", "both"]),
});

export type CreateTraderFormValues = z.input<typeof createTraderSchema>;
export type CreateTraderValues = z.output<typeof createTraderSchema>;
