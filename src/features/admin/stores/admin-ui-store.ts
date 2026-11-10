import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  browserStorage,
  registerPersistedStore,
  type Hydratable,
} from "@/shared/lib/persisted-store";

const MAX_RECENT = 6;

type Saved = {
  sidebarCollapsed: boolean;
  liveUpdates: boolean;
  /** Menu sections the admin opened; others stay folded. */
  openSections: string[];
  /** Recently opened pages, newest first. */
  recent: string[];
};

type AdminUiState = Hydratable &
  Saved & {
    toggleSidebar: () => void;
    toggleLiveUpdates: () => void;
    toggleSection: (label: string) => void;
    /** Opens a section without closing others, e.g. when one of its pages opens. */
    openSection: (label: string) => void;
    visit: (path: string) => void;
  };

/** How this admin likes the workspace laid out, on this device. */
export const useAdminUiStore = registerPersistedStore(
  create<AdminUiState>()(
    persist(
      (set) => ({
        sidebarCollapsed: false,
        liveUpdates: true,
        openSections: [],
        recent: [],
        hydrated: false,
        toggleSidebar: () =>
          set(({ sidebarCollapsed }) => ({ sidebarCollapsed: !sidebarCollapsed })),
        toggleLiveUpdates: () => set(({ liveUpdates }) => ({ liveUpdates: !liveUpdates })),
        toggleSection: (label) =>
          set(({ openSections }) => ({
            openSections: openSections.includes(label)
              ? openSections.filter((item) => item !== label)
              : [...openSections, label],
          })),
        // Returning the same state skips the update, so subscribers do not re-render.
        openSection: (label) =>
          set((state) =>
            state.openSections.includes(label)
              ? state
              : { openSections: [...state.openSections, label] },
          ),
        visit: (path) =>
          set((state) =>
            state.recent[0] === path
              ? state
              : {
                  recent: [path, ...state.recent.filter((item) => item !== path)].slice(
                    0,
                    MAX_RECENT,
                  ),
                },
          ),
      }),
      {
        name: "ankuaru-admin-ui",
        storage: browserStorage<Saved>(),
        partialize: ({ sidebarCollapsed, liveUpdates, openSections, recent }) => ({
          sidebarCollapsed,
          liveUpdates,
          openSections,
          recent,
        }),
        // Saves from before these fields existed lack them.
        merge: (persisted, current) => {
          const saved = (persisted ?? {}) as Partial<Saved>;
          const list = (value: unknown) =>
            Array.isArray(value)
              ? value.filter((item): item is string => typeof item === "string")
              : [];
          return {
            ...current,
            sidebarCollapsed: saved.sidebarCollapsed ?? current.sidebarCollapsed,
            liveUpdates: saved.liveUpdates ?? current.liveUpdates,
            openSections: list(saved.openSections),
            recent: list(saved.recent),
          };
        },
        skipHydration: true,
        onRehydrateStorage: () => () => useAdminUiStore.setState({ hydrated: true }),
      },
    ),
  ),
);
