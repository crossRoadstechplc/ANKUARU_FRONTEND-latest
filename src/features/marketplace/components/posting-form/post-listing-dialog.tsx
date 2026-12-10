import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";

import { useSignedIn } from "@/features/auth/hooks/use-session";
import { usePostListingModal } from "@/features/marketplace/stores/post-listing-modal-store";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/components/ui/dialog";

import { PostingForm } from "./posting-form";

/**
 * "Post a listing" in a modal over the current page. Anyone can fill it in;
 * guests sign in only when they post, and the listing is then saved to their
 * account as a draft. Mounted once at the app root; opened with `openPostListing()`.
 */
export function PostListingDialog() {
  const { open, intent, hide } = usePostListingModal();
  const signedIn = useSignedIn();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // Following a link out of the modal (e.g. "View my listings") closes it.
  useEffect(() => {
    hide();
  }, [pathname, hide]);

  return (
    <Dialog open={open} onOpenChange={(value) => !value && hide()}>
      {/* Full screen on phones; a tall card on larger screens. Only the step scrolls. */}
      <DialogContent className="theme-digital flex h-dvh max-h-dvh w-full max-w-none flex-col gap-0 overflow-hidden rounded-none border-t-border bg-t-surface p-0 font-sans text-t-ink sm:h-auto sm:max-h-[min(860px,calc(100dvh-3rem))] sm:w-[calc(100%-2rem)] sm:max-w-2xl sm:rounded-2xl">
        <div className="shrink-0 px-5 pb-4 pr-12 pt-5 sm:px-7 sm:pt-6">
          <DialogTitle className="font-display text-xl font-bold text-t-ink">
            Post a listing
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm leading-6 text-t-muted">
            {signedIn
              ? "Tell traders what you need or have. Your progress is saved as you go."
              : "No account needed yet: fill it in, and sign in when you post. Your progress is saved as you go."}
          </DialogDescription>
        </div>
        {/* A fresh form (on the saved draft) each time the modal opens. */}
        {open && (
          <PostingForm
            key={intent ?? "all"}
            layout="modal"
            {...(intent ? { initialIntent: intent } : {})}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
