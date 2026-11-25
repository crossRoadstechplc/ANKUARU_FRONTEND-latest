import { create } from "zustand";

import type { PostIntent } from "@/features/marketplace/types/commodity";

type PostListingModalState = {
  open: boolean;
  /** Start on this side (buy / sell) unless the draft already has one. */
  intent: PostIntent | undefined;
  show: (intent?: PostIntent) => void;
  hide: () => void;
};

/** The app-wide "Post a listing" modal; open to everyone, signed in or not. */
export const usePostListingModal = create<PostListingModalState>()((set) => ({
  open: false,
  intent: undefined,
  show: (intent) => set({ open: true, intent }),
  hide: () => set({ open: false }),
}));

/** Opens the "Post a listing" modal over the current page. */
export const openPostListing = (intent?: PostIntent) =>
  usePostListingModal.getState().show(intent);
