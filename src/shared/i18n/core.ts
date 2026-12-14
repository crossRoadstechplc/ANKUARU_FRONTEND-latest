/**
 * Interface languages and the plumbing shared by `useLanguage` and code outside React
 * (API errors, validation messages, formatters). Text lives in `./messages`.
 */

export type Language = "en" | "am" | "om" | "ti";

export const LANGUAGE_IDS: readonly Language[] = ["en", "am", "om", "ti"];

/** One message in every language: [English, Amharic, Afaan Oromoo, Tigrinya]. */
export type Entry = readonly [en: string, am: string, om: string, ti: string];

/** Declares a group of messages; every entry must carry all four languages. */
export function defineMessages<const T extends Record<string, Entry>>(messages: T): T {
  return messages;
}

const INDEX: Record<Language, 0 | 1 | 2 | 3> = { en: 0, am: 1, om: 2, ti: 3 };

/**
 * Locales handed to `Intl`, most specific first. Afaan Oromoo and Tigrinya have thin
 * CLDR data in some browsers; `Intl` then takes the next entry, so dates and numbers
 * never fall back to the visitor's browser language.
 */
const INTL_LOCALES: Record<Exclude<Language, "en">, string[]> = {
  am: ["am-ET", "am"],
  om: ["om-ET", "om", "en-GB"],
  ti: ["ti-ET", "ti", "am-ET"],
};

export function intlLocales(language: Language, english = "en-GB"): string[] {
  return language === "en" ? [english] : INTL_LOCALES[language];
}

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (LANGUAGE_IDS as readonly string[]).includes(value);
}

export type Vars = Record<string, string | number>;

/** Fills `{name}` placeholders; unknown placeholders are left as they are. */
export function interpolate(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

/** The text of `entry` in `language`, falling back to English when a translation is blank. */
export function pick(entry: Entry | undefined, language: Language): string | undefined {
  if (!entry) return undefined;
  return entry[INDEX[language]] || entry[0];
}
