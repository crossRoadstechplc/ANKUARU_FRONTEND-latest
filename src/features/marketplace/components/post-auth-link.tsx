import type { ReactNode } from "react";

import { openPostListing } from "@/features/marketplace/stores/post-listing-modal-store";
import type { PostIntent } from "@/features/marketplace/types/commodity";

type PostAuthLinkProps = {
  intent?: PostIntent;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
};

/**
 * Opens the "Post a listing" modal. Anyone can fill it in; guests are asked to
 * sign in only when they post.
 */
export function PostAuthLink({ intent, className, children, onClick }: PostAuthLinkProps) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={className}
      onClick={() => {
        onClick?.();
        openPostListing(intent);
      }}
    >
      {children}
    </button>
  );
}
