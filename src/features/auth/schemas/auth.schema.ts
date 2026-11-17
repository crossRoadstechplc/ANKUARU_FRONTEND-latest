import { z } from "zod";

import { safeNextPath } from "@/features/auth/lib/session";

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

const phone = z
  .string()
  .trim()
  .regex(/^(?:\+?[1-9]\d{7,14}|0[79]\d{8})$/, "Enter a valid mobile number.");

/** Trader sign-in: a phone number, then (once sent) the 6-digit code sent to it. */
export const phoneSignInSchema = z.object({ phone, phone_otp: z.string().trim() });
export const phoneCodePattern = /^\d{6}$/;

export type SignInValues = z.infer<typeof signInSchema>;
export type PhoneSignInValues = z.infer<typeof phoneSignInSchema>;

/** `?next=` after signing in; only paths inside the app are kept. */
export type LoginSearch = { next?: string | undefined };
export const loginSearchSchema: z.ZodType<LoginSearch, z.ZodTypeDef, unknown> = z.object({
  next: z.string().optional().catch(undefined).transform(safeNextPath),
});

/** The /login route's `validateSearch`. */
export const validateLoginSearch = (search: Record<string, unknown>): LoginSearch =>
  loginSearchSchema.parse(search);
