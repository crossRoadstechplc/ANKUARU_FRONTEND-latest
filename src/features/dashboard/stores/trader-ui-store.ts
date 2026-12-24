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
  /** Sidebar sections folded shut, by their label key (e.g. "dash.nav.account"). */
  collapsedGroups: string[];
  /** The overview's period, in days. */
  range: RangeDays;
  /** My listings as a table or as cards. */
  listingsView: "table" | "cards";
  /** My listings shown per page. */
  listingsPerPage: number;
};

type TraderUiState = Hydratable &
  Saved & {
    toggleSidebar: () => void;
    toggleGroup: (group: string) => void;
    setRange: (range: RangeDays) => void;
    setListingsView: (view: Saved["listingsView"]) => void;
    setListingsPerPage: (perPage: number) => void;
  };

/** How this trader likes the workspace laid out, on this device. */
export const useTraderUiStore = registerPersistedStore(
  create<TraderUiState>()(
    persist(
      (set) => ({
        sidebarCollapsed: false,
        collapsedGroups: [],
        range: 30,
        listingsView: "table",
        listingsPerPage: 10,
        hydrated: false,
        toggleSidebar: () =>
          set(({ sidebarCollapsed }) => ({ sidebarCollapsed: !sidebarCollapsed })),
        toggleGroup: (group) =>
          set(({ collapsedGroups }) => ({
            collapsedGroups: collapsedGroups.includes(group)
              ? collapsedGroups.filter((label) => label !== group)
              : [...collapsedGroups, group],
          })),
        setRange: (range) => set({ range }),
        setListingsView: (listingsView) => set({ listingsView }),
        setListingsPerPage: (listingsPerPage) => set({ listingsPerPage }),
      }),
      {
        name: "ankuaru-trader-ui",
        storage: browserStorage<Saved>(),
        partialize: ({
          sidebarCollapsed,
          collapsedGroups,
          range,
          listingsView,
          listingsPerPage,
        }) => ({
          sidebarCollapsed,
          collapsedGroups,
          range,
          listingsView,
          listingsPerPage,
        }),
        skipHydration: true,
        onRehydrateStorage: () => () => useTraderUiStore.setState({ hydrated: true }),
      },
    ),
  ),
);
