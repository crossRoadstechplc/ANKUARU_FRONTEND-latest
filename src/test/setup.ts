import "@testing-library/jest-dom/vitest";
import { beforeEach } from "vitest";

import "@/features/admin/stores/admin-ui-store";
import "@/features/auth/stores/session-store";
import "@/features/dashboard/stores/trader-ui-store";
import "@/features/marketplace/stores/listing-draft-store";
import "@/features/marketplace/stores/preferences-store";
import "@/features/marketplace/stores/saved-listings-store";
import "@/features/marketplace/stores/saved-searches-store";
import { resetPersistedStores } from "@/shared/lib/persisted-store";

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

// Charts size themselves with ResizeObserver, which jsdom does not provide.
class NoopResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Object.defineProperty(window, "ResizeObserver", {
  writable: true,
  configurable: true,
  value: NoopResizeObserver,
});

// Zustand stores live for the whole test file: start every test unhydrated and empty.
beforeEach(() => {
  resetPersistedStores();
  localStorage.clear();
});
