import { useEffect } from "react";

import { titles } from "./messages/titles";
import { translateIn } from "./translate";
import { useLanguage, type Language, type MessageKey } from "./use-language";

/** Every page title's English text, to its key. */
const BY_ENGLISH = new Map<string, MessageKey>(
  Object.entries(titles).map(([key, [english]]) => [english, key as MessageKey]),
);
const FOREX = / forex rates$/;
const ITEM_PRICE = / price in Ethiopia$/;

/** One piece of a title ("Users", "Admin", "ANKUARU") in the language, or unchanged. */
function part(text: string, language: Language): string {
  const key = BY_ENGLISH.get(text);
  if (key) return translateIn(language, key);
  if (FOREX.test(text)) {
    return translateIn(language, "ptitle.forexRates", { bank: text.replace(FOREX, "") });
  }
  if (ITEM_PRICE.test(text)) {
    return translateIn(language, "ptitle.itemPrice", { item: text.replace(ITEM_PRICE, "") });
  }
  return text;
}

/** "Users · Admin — ANKUARU" with each known piece translated; names and the brand stay. */
export function translateTitle(title: string, language: Language): string {
  if (language === "en") return title;
  const whole = BY_ENGLISH.get(title);
  if (whole) return translateIn(language, whole);
  return title
    .split(" — ")
    .map((section) =>
      section
        .split(" · ")
        .map((piece) => part(piece, language))
        .join(" · "),
    )
    .join(" — ");
}

/**
 * Keeps the browser tab's title in the interface language. The router writes each
 * page's English title into <head>; this follows those writes (and language
 * changes) and puts the translation in its place.
 */
export function useTranslatedTitle() {
  const { language } = useLanguage();
  useEffect(() => {
    let english = document.title;
    let shown = "";
    const apply = () => {
      if (document.title === shown) return;
      english = document.title;
      shown = translateTitle(english, language);
      if (shown !== english) document.title = shown;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      // Hand the English title back so the next language starts from it.
      if (document.title === shown) document.title = english;
    };
  }, [language]);
}
