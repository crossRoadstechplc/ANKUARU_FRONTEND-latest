import { usePreferencesStore } from "@/features/marketplace/stores/preferences-store";

import { interpolate, intlLocales, isLanguage, pick, type Language, type Vars } from "./core";
import { catalog, type MessageKey, type PluralKey } from "./messages";

/**
 * Turns the language menu on or off. While it is off the site always shows English,
 * so nobody who picked another language earlier is left without a way back.
 */
export const LANGUAGE_SWITCH_ENABLED = true;

/** The interface language outside React: the saved choice once it has loaded, else English. */
export function currentLanguage(): Language {
  if (!LANGUAGE_SWITCH_ENABLED) return "en";
  const { hydrated, language } = usePreferencesStore.getState();
  return hydrated && isLanguage(language) ? language : "en";
}

export function isMessageKey(value: unknown): value is MessageKey {
  return typeof value === "string" && Object.hasOwn(catalog, value);
}

/** The text for `key` in `language`, with `{name}` placeholders filled from `vars`. */
export function translateIn(language: Language, key: MessageKey, vars?: Vars): string {
  return interpolate(pick(catalog[key], language) ?? key, vars);
}

/** The text for `key` in the current language; for code outside React components. */
export function translate(key: MessageKey, vars?: Vars): string {
  return translateIn(currentLanguage(), key, vars);
}

const pluralRules = new Map<Language, Intl.PluralRules>();

/** `${base}.one` or `${base}.other`, chosen by the language's plural rules; fills `{count}`. */
export function translatePluralIn(
  language: Language,
  base: PluralKey,
  count: number,
  vars?: Vars,
): string {
  let rules = pluralRules.get(language);
  if (!rules) {
    rules = new Intl.PluralRules(intlLocales(language, "en-US"));
    pluralRules.set(language, rules);
  }
  const form = rules.select(count) === "one" ? "one" : "other";
  return translateIn(language, `${base}.${form}` as MessageKey, {
    count: formatNumberIn(language, count),
    ...vars,
  });
}

const REF_SEPARATOR = "\u241F";

/**
 * A message key with values, packed into one string for places that only carry text,
 * such as a zod schema's message: `messageRef("validation.maxChars", { max: 100 })`.
 * `translateMaybe` (and `tx` from `useLanguage`) unpacks and translates it. Values may
 * themselves be refs.
 */
export function messageRef(key: MessageKey, vars?: Vars): string {
  return vars ? `${key}${REF_SEPARATOR}${JSON.stringify(vars)}` : key;
}

let byEnglish: Map<string, MessageKey> | null = null;

/** The key whose English text is exactly `text` (the first one, common keys first). */
export function englishKey(text: string): MessageKey | undefined {
  if (!byEnglish) {
    byEnglish = new Map();
    for (const [key, entry] of Object.entries(catalog)) {
      if (!byEnglish.has(entry[0])) byEnglish.set(entry[0], key as MessageKey);
    }
  }
  return byEnglish.get(text);
}

/**
 * Text that may be a message key or `messageRef` (validation messages declared in
 * schemas) or text that is already readable (an API message, or an English label kept
 * in a config list). Keys are translated, and so is English text the catalog knows;
 * other text is kept as it is.
 */
export function translateMaybe(language: Language, text: string, vars?: Vars): string {
  const [key, packed] = text.split(REF_SEPARATOR, 2);
  if (!isMessageKey(key)) {
    if (language === "en" || packed !== undefined) return text;
    const known = englishKey(text);
    return known ? translateIn(language, known, vars) : text;
  }
  let values: Vars | undefined = vars;
  if (packed) {
    try {
      const parsed = JSON.parse(packed) as Vars;
      values = { ...parsed, ...vars };
    } catch {
      /* malformed values: translate the key alone */
    }
  }
  if (values) {
    values = Object.fromEntries(
      Object.entries(values).map(([name, value]) => [
        name,
        typeof value === "string" ? translateMaybe(language, value) : value,
      ]),
    );
  }
  return translateIn(language, key, values);
}

function formatNumberIn(language: Language, value: number) {
  return numberFormat().formatIn(language, value);
}

const cache = new Map<string, Intl.DateTimeFormat | Intl.NumberFormat | Intl.RelativeTimeFormat>();

function cached<T extends Intl.DateTimeFormat | Intl.NumberFormat | Intl.RelativeTimeFormat>(
  kind: string,
  locales: string[],
  options: object,
  make: (locales: string[]) => T,
): T {
  const id = `${kind}|${locales.join(",")}|${JSON.stringify(options)}`;
  let formatter = cache.get(id) as T | undefined;
  if (!formatter) {
    formatter = make(locales);
    cache.set(id, formatter);
  }
  return formatter;
}

/**
 * A date formatter shaped like `Intl.DateTimeFormat` that formats in the interface
 * language at the moment it is called. `english` is the locale used for English
 * (en-GB writes "3 Mar 2025"; en-US "Mar 3, 2025").
 */
export function dateFormat(options: Intl.DateTimeFormatOptions, english = "en-GB") {
  const get = (language: Language) =>
    cached("date", intlLocales(language, english), options, (locales) => {
      return new Intl.DateTimeFormat(locales, options);
    });
  return {
    format: (date?: Date | number) => get(currentLanguage()).format(date),
    formatIn: (language: Language, date?: Date | number) => get(language).format(date),
    formatToParts: (date?: Date | number) => get(currentLanguage()).formatToParts(date),
    formatRange: (start: Date | number, end: Date | number) =>
      get(currentLanguage()).formatRange(start, end),
  };
}

/** A number formatter shaped like `Intl.NumberFormat`, in the interface language. */
export function numberFormat(options: Intl.NumberFormatOptions = {}, english = "en-US") {
  const get = (language: Language) =>
    cached("number", intlLocales(language, english), options, (locales) => {
      return new Intl.NumberFormat(locales, options);
    });
  return {
    format: (value: number | bigint) => get(currentLanguage()).format(value),
    formatIn: (language: Language, value: number | bigint) => get(language).format(value),
  };
}

/** A relative-time formatter ("3 days ago") in the interface language. */
export function relativeTimeFormat(options: Intl.RelativeTimeFormatOptions = {}) {
  const get = (language: Language) =>
    cached("relative", intlLocales(language, "en"), options, (locales) => {
      return new Intl.RelativeTimeFormat(locales, options);
    });
  return {
    format: (value: number, unit: Intl.RelativeTimeFormatUnit) =>
      get(currentLanguage()).format(value, unit),
  };
}

const plainNumber = numberFormat();

/** A whole or decimal number with the language's grouping, e.g. 12,500. */
export function formatNumber(value: number): string {
  return plainNumber.format(value);
}

const mediumDate = dateFormat({ dateStyle: "medium" });

/** A date such as "3 Mar 2025" in the interface language. */
export function formatDate(value: Date | string | number): string {
  return mediumDate.format(new Date(value));
}

/**
 * A label map (`{ moderator: "Moderator" }`) whose values read in the interface
 * language: English text the catalog knows is translated each time a value is read,
 * so lookups made while rendering follow the language switch.
 */
export function localized<T extends Record<string, string>>(labels: T): T {
  return new Proxy(labels, {
    get(target, property, receiver) {
      const value: unknown = Reflect.get(target, property, receiver);
      return typeof value === "string" ? translateMaybe(currentLanguage(), value) : value;
    },
  });
}
