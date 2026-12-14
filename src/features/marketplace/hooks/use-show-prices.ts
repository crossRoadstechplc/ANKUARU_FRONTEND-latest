import { useSession } from "@/features/auth/hooks/use-session";
import { usePreferencesStore } from "@/features/marketplace/stores/preferences-store";
import { useHydrated } from "@/shared/lib/persisted-store";
import { translate } from "@/shared/i18n/translate";

/**
 * Whether prices may be shown. Prices are for signed-in traders only: visitors
 * (and the moment before the session loads) see a sign-in prompt instead.
 */
export function useShowPrices() {
  useHydrated(usePreferencesStore);
  const preference = usePreferencesStore((state) => state.showPrices);
  const toggle = usePreferencesStore((state) => state.toggleShowPrices);
  const locked = useSession().status !== "signed-in";
  return { showPrices: !locked && preference, toggle, locked };
}

export function maskPrice(formatted: string, show: boolean): string {
  if (show) return formatted;
  if (formatted === translate("card.priceOnRequest")) return formatted;
  return "••••";
}
