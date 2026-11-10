import { useEffect } from "react";

import { usePreferencesStore } from "@/features/marketplace/stores/preferences-store";
import { useHydrated } from "@/shared/lib/persisted-store";

/** Applies the stored color theme to the page and offers a toggle. */
export function useMarketplaceTheme() {
  useHydrated(usePreferencesStore);
  const theme = usePreferencesStore((state) => state.theme);
  const toggleTheme = usePreferencesStore((state) => state.toggleTheme);

  useEffect(() => {
    document.documentElement.dataset["marketplaceTheme"] = theme;
  }, [theme]);

  return { dark: theme === "dark", toggleTheme };
}
