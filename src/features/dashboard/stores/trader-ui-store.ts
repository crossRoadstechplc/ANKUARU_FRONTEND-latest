import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { RangeDays } from "@/features/dashboard/lib/trader-stats";
import {
  browserStorage,
  registerPersistedStore,
  type Hydratable,
} from "@/shared/lib/persisted-store";

type Saved = {
  /** The desktop sidebar shows icons only. */
  sidebarCollapsed: boolean;
  /** The overview's period, in days. */
  range: RangeDays;
  /** My listings as a table or as cards. */
  listingsView: "table" | "cards";
};

type TraderUiState = Hydratable &
  Saved & {
    toggleSidebar: () => void;
    setRange: (range: RangeDays) => void;
    setListingsView: (view: Saved["listingsView"]) => void;
  };

/** How this trader likes the workspace laid out, on this device. */
export const useTraderUiStore = registerPersistedStore(
  create<TraderUiState>()(
    persist(
      (set) => ({
        sidebarCollapsed: false,
        range: 30,
        listingsView: "table",
        hydrated: false,
        toggleSidebar: () =>
          set(({ sidebarCollapsed }) => ({ sidebarCollapsed: !sidebarCollapsed })),
        setRange: (range) => set({ range }),
        setListingsView: (listingsView) => set({ listingsView }),
      }),
      {
        name: "ankuaru-trader-ui",
        storage: browserStorage<Saved>(),
        partialize: ({ sidebarCollapsed, range, listingsView }) => ({
          sidebarCollapsed,
          range,
          listingsView,
        }),
        skipHydration: true,
        onRehydrateStorage: () => () => useTraderUiStore.setState({ hydrated: true }),
      },
    ),
  ),
);
