import { z } from "zod";

import { safeNextPath } from "@/features/auth/lib/session";
import { requiredText } from "@/shared/lib/validation";

/** The same rules as the API's account endpoints. */
const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address.")
  .max(254, "Use a shorter email address.")
  .email("Enter a valid email address.");

const tooManyBytes = (value: string) => new TextEncoder().encode(value).length > 1024;

export const signInSchema = z.object({
  email,
  password: z
    .string()
    .min(1, "Enter your password.")
    .refine((value) => !tooManyBytes(value), "Your password is too long."),
});

export const registerSchema = signInSchema.extend({
  password: z
    .string()
    .min(12, "Use a password with at least 12 characters.")
    .refine((value) => !tooManyBytes(value), "Use a password of at most 1024 bytes."),
  display_name: requiredText("Enter your full name.", 100),
  role: z.enum(["buyer", "seller", "both"], { message: "Choose how you trade." }),
  phone: z.string().trim().regex(/^(?:\+?[1-9]\d{7,14}|0[79]\d{8})$/, "Enter a valid mobile number."),
  city: requiredText("Enter your city.", 100),
  phone_otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit code sent to your phone."),
});

export type SignInValues = z.infer<typeof signInSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;

/** `?next=` after signing in; only paths inside the app are kept. */
export type LoginSearch = { next?: string | undefined };
export const loginSearchSchema: z.ZodType<LoginSearch, z.ZodTypeDef, unknown> = z.object({
  next: z.string().optional().catch(undefined).transform(safeNextPath),
});

/** The /login route's `validateSearch`. */
export const validateLoginSearch = (search: Record<string, unknown>): LoginSearch =>
  loginSearchSchema.parse(search);
