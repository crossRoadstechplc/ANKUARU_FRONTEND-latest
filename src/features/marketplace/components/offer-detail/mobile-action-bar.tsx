import { useSignedIn } from "@/features/auth/hooks/use-session";
import { Heart, MessageCircle } from "lucide-react";

import { cn } from "@/shared/lib/utils";

import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import { useLanguage } from "@/shared/i18n/use-language";

/** Save and contact, pinned to the bottom on small screens. */
export function MobileActionBar({
  postId,
  categoryId,
  primaryLabel,
  contactHint,
  disabled,
  onContact,
  onContactIntent,
}: {
  postId: string;
  /** For analytics when the listing is saved. */
  categoryId?: string;
  primaryLabel: string;
  /** What the visitor must do before contacting. */
  contactHint?: string | undefined;
  /** The action is shown but not available, e.g. a reached daily limit. */
  disabled?: boolean | undefined;
  onContact: () => void;
  /** Called when a contact action is likely, to start loading the form early. */
  onContactIntent: () => void;
}) {
  const { t } = useLanguage();
  const { savedIds, toggleSaved } = useSavedListings();
  // Saving listings is for signed-in traders.
  const canSave = useSignedIn();
  const saved = savedIds.includes(postId);
  const onSave = () => toggleSaved(postId, categoryId);
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-t-border bg-t-surface/95 px-4 pt-3 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.25)] backdrop-blur md:hidden">
      {contactHint && (
        <p className="mx-auto mb-2 max-w-5xl text-center text-xs text-t-muted">{contactHint}</p>
      )}
      <div className="mx-auto flex max-w-5xl gap-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {canSave && (
          <button
            type="button"
            onClick={onSave}
            aria-pressed={saved}
            className={cn(
              "ank-btn inline-flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold",
              saved ? "border-t-primary bg-t-soft text-t-primary" : "border-t-border text-t-ink",
            )}
          >
            <Heart className={cn("h-4 w-4", saved && "fill-current")} aria-hidden />
            {t(saved ? "card.saved" : "card.save")}
          </button>
        )}
        <button
          type="button"
          onClick={onContact}
          disabled={disabled}
          onPointerEnter={() => void onContactIntent()}
          onFocus={() => void onContactIntent()}
          className="ank-btn inline-flex h-12 min-w-0 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-t-primary px-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden />
          <span className="truncate">{primaryLabel}</span>
        </button>
      </div>
    </div>
  );
}
