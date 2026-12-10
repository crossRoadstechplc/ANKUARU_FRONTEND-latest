import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  browserStorage,
  registerPersistedStore,
  type Hydratable,
} from "@/shared/lib/persisted-store";

const RECENT_LIMIT = 5;

type Preferences = {
  showPrices: boolean;
  theme: "light" | "dark";
  recentSearches: string[];
  /** Interface language: English, Amharic, Afaan Oromoo or Tigrinya. */
  language: "en" | "am" | "om" | "ti";
};

type PreferencesState = Hydratable &
  Preferences & {
    toggleShowPrices: () => void;
    toggleTheme: () => void;
    addRecentSearch: (query: string) => void;
    setLanguage: (language: Preferences["language"]) => void;
  };

/** Reads the separate keys each preference used before the store existed. */
function legacyPreferences(): Partial<Preferences> | undefined {
  const prices = localStorage.getItem("ankuaru-show-prices");
  const theme = localStorage.getItem("ankuaru-color-theme");
  const recent: unknown = JSON.parse(localStorage.getItem("ankuaru-recent-searches") ?? "null");
  const legacy: Partial<Preferences> = {};
  if (prices === "0" || prices === "1") legacy.showPrices = prices === "1";
  if (theme === "dark" || theme === "light") legacy.theme = theme;
  if (Array.isArray(recent)) legacy.recentSearches = recent;
  return Object.keys(legacy).length ? legacy : undefined;
}

/** Per-device display preferences and recent marketplace searches. */
export const usePreferencesStore = registerPersistedStore(
  create<PreferencesState>()(
    persist(
      (set) => ({
        showPrices: true,
        theme: "light",
        recentSearches: [],
        language: "en",
        hydrated: false,
        toggleShowPrices: () => set(({ showPrices }) => ({ showPrices: !showPrices })),
        toggleTheme: () => set(({ theme }) => ({ theme: theme === "dark" ? "light" : "dark" })),
        setLanguage: (language) => set({ language }),
        addRecentSearch: (query) =>
          set(({ recentSearches }) => ({
            recentSearches: [query, ...recentSearches.filter((item) => item !== query)].slice(
              0,
              RECENT_LIMIT,
            ),
          })),
      }),
      {
        name: "ankuaru-preferences",
        storage: browserStorage<Preferences>((raw) =>
          raw === null ? legacyPreferences() : undefined,
        ),
        partialize: ({ showPrices, theme, recentSearches, language }) => ({
          showPrices,
          theme,
          recentSearches,
          language,
        }),
        // Stored values are only trusted when they have the expected shape.
        merge: (persisted, current) => {
          const saved = (persisted ?? {}) as Partial<Preferences>;
          return {
            ...current,
            showPrices:
              typeof saved.showPrices === "boolean" ? saved.showPrices : current.showPrices,
            theme: saved.theme === "dark" || saved.theme === "light" ? saved.theme : current.theme,
            language: ["en", "am", "om", "ti"].includes(saved.language as string)
              ? (saved.language as Preferences["language"])
              : current.language,
            recentSearches: Array.isArray(saved.recentSearches)
              ? saved.recentSearches
                  .filter((item) => typeof item === "string")
                  .slice(0, RECENT_LIMIT)
              : current.recentSearches,
          };
        },
        skipHydration: true,
        onRehydrateStorage: () => () => usePreferencesStore.setState({ hydrated: true }),
      },
    ),
  ),
);
