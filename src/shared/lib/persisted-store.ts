import { useEffect } from "react";
import { createJSONStorage, type StateStorage } from "zustand/middleware";

/** Persisted stores track whether browser storage has been read yet. */
export type Hydratable = { hydrated: boolean };

/**
 * The parts of a Zustand store built with `persist` that hydration needs.
 * Method syntax keeps any store's state assignable to `Hydratable`.
 */
export type PersistedStore<S extends Hydratable> = {
  getState(): S;
  getInitialState(): S;
  setState(partial: Partial<S>): unknown;
  persist: {
    rehydrate(): Promise<void> | void;
    getOptions(): { name?: string | undefined };
  };
};

/**
 * JSON localStorage for `persist` that never throws (private mode, disabled
 * storage, server rendering). `readLegacy` turns a value saved before the stores
 * existed into state, so earlier saves survive; it receives the key's raw value,
 * or null when the key is empty.
 */
export function browserStorage<S>(readLegacy?: (raw: string | null) => Partial<S> | undefined) {
  const storage: StateStorage = {
    getItem(name) {
      try {
        const raw = localStorage.getItem(name);
        if (!readLegacy) return raw;
        const parsed: unknown = raw === null ? null : JSON.parse(raw);
        if (parsed && typeof parsed === "object" && "state" in parsed) return raw;
        const state = readLegacy(raw);
        return state === undefined ? null : JSON.stringify({ state, version: 0 });
      } catch {
        return null;
      }
    },
    setItem(name, value) {
      try {
        localStorage.setItem(name, value);
      } catch {
        // State still works for this visit without persistent storage.
      }
    },
    removeItem(name) {
      try {
        localStorage.removeItem(name);
      } catch {
        /* ignore */
      }
    },
  };
  return createJSONStorage<S>(() => storage);
}

const registry = new Set<PersistedStore<Hydratable>>();
const listening = new Set<string>();

/** Records a store so tests can reset it; returns the store unchanged. */
export function registerPersistedStore<T extends PersistedStore<Hydratable>>(store: T): T {
  registry.add(store);
  return store;
}

/**
 * Reads browser storage into the store once, and follows changes made in other
 * tabs. Stores skip hydration at creation so the first client render matches the
 * server's; this runs after it, from `useHydrated` or the first imperative read.
 */
export function hydrate<S extends Hydratable>(store: PersistedStore<S>) {
  if (typeof window === "undefined" || store.getState().hydrated) return;
  void store.persist.rehydrate();
  const name = store.persist.getOptions().name;
  if (!name || listening.has(name)) return;
  listening.add(name);
  window.addEventListener("storage", (event) => {
    if (event.key !== name && event.key !== null) return;
    if (event.newValue === null) {
      // Cleared in another tab: rehydrating would keep this tab's state.
      store.setState({ ...store.getInitialState(), hydrated: true });
    } else {
      void store.persist.rehydrate();
    }
  });
}

/** Hydrates `store` after the component mounts. */
export function useHydrated<S extends Hydratable>(store: PersistedStore<S>) {
  useEffect(() => hydrate(store), [store]);
}

/** Tests: every store back to its initial, not-yet-hydrated state. */
export function resetPersistedStores() {
  for (const store of registry) store.setState(store.getInitialState());
}
