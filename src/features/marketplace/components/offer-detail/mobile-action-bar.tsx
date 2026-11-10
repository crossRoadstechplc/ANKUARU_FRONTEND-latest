import { MessageCircle } from "lucide-react";

import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";

/** Save and contact, pinned to the bottom on small screens. */
export function MobileActionBar({
  postId,
  primaryLabel,
  contactHint,
  onContact,
  onContactIntent,
}: {
  postId: string;
  primaryLabel: string;
  /** What the visitor must do before contacting. */
  contactHint?: string | undefined;
  onContact: () => void;
  /** Called when a contact action is likely, to start loading the form early. */
  onContactIntent: () => void;
}) {
  const { savedIds, toggleSaved } = useSavedListings();
  const saved = savedIds.includes(postId);
  const onSave = () => toggleSaved(postId);
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-t-border bg-t-surface/95 p-4 backdrop-blur md:hidden">
      {contactHint && (
        <p className="mx-auto mb-2 max-w-5xl text-center text-xs text-t-muted">{contactHint}</p>
      )}
      <div className="mx-auto flex max-w-5xl gap-3 pb-[env(safe-area-inset-bottom)]">
        <button
          type="button"
          onClick={onSave}
          className="ank-btn h-12 flex-1 rounded-xl border border-t-border text-sm font-semibold md:max-w-[10rem]"
        >
          {saved ? "Saved" : "Save"}
        </button>
        <button
          type="button"
          onClick={onContact}
          onPointerEnter={() => void onContactIntent()}
          onFocus={() => void onContactIntent()}
          className="ank-btn inline-flex h-12 flex-[1.4] items-center justify-center gap-2 rounded-xl bg-t-cta text-sm font-bold text-white shadow-[0_10px_24px_-12px_oklch(0.68_0.18_45_/_0.9)]"
        >
          <MessageCircle className="h-4 w-4" />
          {primaryLabel}
        </button>
      </div>
    </div>
  );
}
