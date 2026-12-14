import { z } from "zod";

import { safeNextPath } from "@/features/auth/lib/session";

/** The same rules as the API's account endpoints. */
const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "validation.emailRequired")
  .max(254, "validation.emailTooLong")
  .email("validation.emailInvalid");

const tooManyBytes = (value: string) => new TextEncoder().encode(value).length > 1024;

export const signInSchema = z.object({
  email,
  password: z
    .string()
    .min(1, "validation.passwordRequired")
    .refine((value) => !tooManyBytes(value), "validation.passwordTooLong"),
});

/** A trader's mobile number: Ethiopian (09…/07…) or international (+country code). */
export const phonePattern = /^(?:\+?[1-9]\d{7,14}|0[79]\d{8})$/;
/** The SMS code and the sign-in PIN are both 6 digits. */
export const sixDigitPattern = /^\d{6}$/;

export type SignInValues = z.infer<typeof signInSchema>;

/** `?next=` after signing in; only paths inside the app are kept. */
export type LoginSearch = { next?: string | undefined };
export const loginSearchSchema: z.ZodType<LoginSearch, z.ZodTypeDef, unknown> = z.object({
  next: z.string().optional().catch(undefined).transform(safeNextPath),
});

/** The /login route's `validateSearch`. */
export const validateLoginSearch = (search: Record<string, unknown>): LoginSearch =>
  loginSearchSchema.parse(search);
