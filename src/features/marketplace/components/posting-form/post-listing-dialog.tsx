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
      <DialogContent className="theme-digital max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border-t-border bg-t-surface p-5 font-sans text-t-ink sm:p-7">
        <div className="pr-6">
          <DialogTitle className="font-display text-xl font-bold text-t-ink">
            Post a listing
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm leading-6 text-t-muted">
            {signedIn
              ? "Share what you need or what you have available. You can review everything before submitting."
              : "Fill in your listing. No account needed yet. You'll sign in when you post, and it's saved to your account as a draft."}
          </DialogDescription>
        </div>
        {/* A fresh form (on the saved draft) each time the modal opens. */}
        {open && (
          <PostingForm key={intent ?? "all"} {...(intent ? { initialIntent: intent } : {})} />
        )}
      </DialogContent>
    </Dialog>
  );
}
