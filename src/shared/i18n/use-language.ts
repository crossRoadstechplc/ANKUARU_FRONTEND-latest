import { useCallback, useEffect, useMemo } from "react";

import { usePreferencesStore } from "@/features/marketplace/stores/preferences-store";
import { useHydrated } from "@/shared/lib/persisted-store";

import type { Language, Vars } from "./core";
import type { MessageKey, PluralKey } from "./messages";
import {
  LANGUAGE_SWITCH_ENABLED,
  translateIn,
  translateMaybe,
  translatePluralIn,
} from "./translate";

export type { Language } from "./core";
export type { MessageKey } from "./messages";
export { LANGUAGE_SWITCH_ENABLED } from "./translate";

/** The languages offered in the language menus, in the order shown. */
export const LANGUAGES: { id: Language; label: string; name: string }[] = [
  { id: "en", label: "EN", name: "English" },
  { id: "am", label: "አማ", name: "አማርኛ (Amharic)" },
  { id: "om", label: "OR", name: "Afaan Oromoo (Oromo)" },
  { id: "ti", label: "ትግ", name: "ትግርኛ (Tigrinya)" },
];

/**
 * The chosen interface language (remembered on this device) and its text:
 * - `t(key, vars)` for a message, with `{name}` placeholders filled from `vars`;
 * - `tp(base, count)` for a message with `.one` / `.other` forms;
 * - `tx(text)` for text that may be a message key (validation) or already readable.
 * Server render and first paint use English until the saved choice loads.
 */
export function useLanguage() {
  useHydrated(usePreferencesStore);
  const hydrated = usePreferencesStore((state) => state.hydrated);
  const saved = usePreferencesStore((state) => state.language);
  const language: Language = LANGUAGE_SWITCH_ENABLED && hydrated ? saved : "en";
  const setLanguage = usePreferencesStore((state) => state.setLanguage);
  const t = useCallback(
    (key: MessageKey, vars?: Vars) => translateIn(language, key, vars),
    [language],
  );
  const tp = useCallback(
    (base: PluralKey, count: number, vars?: Vars) =>
      translatePluralIn(language, base, count, vars),
    [language],
  );
  const tx = useCallback(
    (text: string, vars?: Vars) => translateMaybe(language, text, vars),
    [language],
  );
  return useMemo(
    () => ({ language, setLanguage, t, tp, tx }),
    [language, setLanguage, t, tp, tx],
  );
}

/** Keeps <html lang> in step with the chosen language, for screen readers and fonts. */
export function useDocumentLanguage() {
  const { language } = useLanguage();
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
}
