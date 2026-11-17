import { create } from "zustand";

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

/** Opens the sign-in modal; after signing in, goes to `next` (or stays put). */
export const openSignIn = (next?: string | null) => useSignInModal.getState().show(next);
