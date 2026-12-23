import { create } from "zustand";

import { track, type SignInReason } from "@/shared/lib/analytics";

type SignInModalState = {
  open: boolean;
  /** Where to go after signing in; null stays on the current page (and reloads its data). */
  next: string | null;
  show: (next?: string | null) => void;
  hide: () => void;
};

/** The app-wide sign-in modal: anything that needs a signed-in trader opens it. */
export const useSignInModal = create<SignInModalState>()((set) => ({
  open: false,
  next: null,
  show: (next = null) => set({ open: true, next }),
  hide: () => set({ open: false, next: null }),
}));

/**
 * Opens the sign-in modal; after signing in, goes to `next` (or stays put).
 * `reason` says what asked for it, for analytics; a modal already open is not a new prompt.
 */
export const openSignIn = (reason: SignInReason, next?: string | null) => {
  if (!useSignInModal.getState().open) track("sign_in_prompt", { reason });
  useSignInModal.getState().show(next);
};
