import { z } from "zod";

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

/** A non-empty trimmed string up to `max` characters, with a readable message. */
export function requiredText(message: string, max = 4000) {
  return z.string().trim().min(1, message).max(max, `Use at most ${max} characters.`);
}

/** Optional free text: trimmed, empty allowed, bounded like the API. */
export function optionalText(max = 4000) {
  return z.string().trim().max(max, `Use at most ${max} characters.`);
}
