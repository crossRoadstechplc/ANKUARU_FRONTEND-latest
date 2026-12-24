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
  /** The Prices page: the currency prices are shown in, and the city last chosen. */
  priceCurrency: PriceCurrency;
  priceCity: string;
  /** Prices page: starred items (ids) and the list or grid layout. */
  priceFavorites: string[];
  priceView: "list" | "grid";
};

const FAVORITES_LIMIT = 100;

export const PRICE_CURRENCIES = ["ETB", "USD", "EUR", "AED"] as const;
export type PriceCurrency = (typeof PRICE_CURRENCIES)[number];

type PreferencesState = Hydratable &
  Preferences & {
    toggleShowPrices: () => void;
    toggleTheme: () => void;
    addRecentSearch: (query: string) => void;
    setLanguage: (language: Preferences["language"]) => void;
    setPriceCurrency: (currency: PriceCurrency) => void;
    setPriceCity: (city: string) => void;
    togglePriceFavorite: (itemId: string) => void;
    setPriceView: (view: Preferences["priceView"]) => void;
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
        priceCurrency: "ETB",
        priceCity: "addis-ababa",
        priceFavorites: [],
        priceView: "list",
        hydrated: false,
        toggleShowPrices: () => set(({ showPrices }) => ({ showPrices: !showPrices })),
        toggleTheme: () => set(({ theme }) => ({ theme: theme === "dark" ? "light" : "dark" })),
        setLanguage: (language) => set({ language }),
        setPriceCurrency: (priceCurrency) => set({ priceCurrency }),
        setPriceCity: (priceCity) => set({ priceCity }),
        togglePriceFavorite: (itemId) =>
          set(({ priceFavorites }) => ({
            priceFavorites: priceFavorites.includes(itemId)
              ? priceFavorites.filter((id) => id !== itemId)
              : [...priceFavorites, itemId].slice(-FAVORITES_LIMIT),
          })),
        setPriceView: (priceView) => set({ priceView }),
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
        partialize: ({
          showPrices,
          theme,
          recentSearches,
          language,
          priceCurrency,
          priceCity,
          priceFavorites,
          priceView,
        }) => ({
          showPrices,
          theme,
          recentSearches,
          language,
          priceCurrency,
          priceCity,
          priceFavorites,
          priceView,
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
            priceCurrency: PRICE_CURRENCIES.includes(saved.priceCurrency as PriceCurrency)
              ? (saved.priceCurrency as PriceCurrency)
              : current.priceCurrency,
            priceCity:
              typeof saved.priceCity === "string" && /^[a-z0-9-]{1,60}$/.test(saved.priceCity)
                ? saved.priceCity
                : current.priceCity,
            priceFavorites: Array.isArray(saved.priceFavorites)
              ? saved.priceFavorites
                  .filter((id) => typeof id === "string" && /^[a-z0-9-]{1,60}$/.test(id))
                  .slice(-FAVORITES_LIMIT)
              : current.priceFavorites,
            priceView: saved.priceView === "grid" ? "grid" : current.priceView,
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
