import { useEffect } from "react";

import { usePreferencesStore } from "@/features/marketplace/stores/preferences-store";
import { useHydrated } from "@/shared/lib/persisted-store";

import { am, en, type MessageKey } from "./messages";

export type Language = "en" | "am";

const MESSAGES: Record<Language, Record<MessageKey, string>> = { en, am };

/**
 * Turns the header's EN | አማ switch on or off. While it is off the site always shows
 * English, so nobody who picked Amharic earlier is left without a way back.
 */
export const LANGUAGE_SWITCH_ENABLED = false;

/**
 * The chosen interface language (remembered on this device) and `t(key)` for its text.
 * Server render and first paint use English until the saved choice loads.
 */
export function useLanguage() {
  useHydrated(usePreferencesStore);
  const saved = usePreferencesStore((state) => state.language);
  const language: Language = LANGUAGE_SWITCH_ENABLED ? saved : "en";
  const setLanguage = usePreferencesStore((state) => state.setLanguage);
  const t = (key: MessageKey) => MESSAGES[language][key] ?? en[key];
  return { language, setLanguage, t };
}

/** Keeps <html lang> in step with the chosen language, for screen readers and fonts. */
export function useDocumentLanguage() {
  const { language } = useLanguage();
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
}
