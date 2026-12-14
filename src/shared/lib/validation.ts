import { z } from "zod";

import { messageRef } from "@/shared/i18n/translate";
import type { MessageKey } from "@/shared/i18n/use-language";

/** One of `values`; anything else, including a missing value, becomes `fallback`. */
export function oneOf<const T extends string, F extends T | undefined>(
  values: readonly T[],
  fallback: F,
) {
  return z
    .custom<T | F>(
      (value) => typeof value === "string" && (values as readonly string[]).includes(value),
    )
    .catch(fallback);
}

/** The "Use at most {max} characters." message, for schemas. */
export const maxChars = (max: number) => messageRef("validation.maxChars", { max });

/** A non-empty trimmed string up to `max` characters; `message` is a message key. */
export function requiredText(message: MessageKey, max = 4000) {
  return z.string().trim().min(1, message).max(max, maxChars(max));
}

/** Optional free text: trimmed, empty allowed, bounded like the API. */
export function optionalText(max = 4000) {
  return z.string().trim().max(max, maxChars(max));
}
