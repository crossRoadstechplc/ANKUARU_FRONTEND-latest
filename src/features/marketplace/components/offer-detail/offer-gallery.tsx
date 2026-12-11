import { useSignedIn } from "@/features/auth/hooks/use-session";
import { Bookmark, Share2 } from "lucide-react";
import { useEffect, useState } from "react";

import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import {
  categoryLabel,
  gradeDisplay,
  processLabel,
} from "@/features/marketplace/lib/commodity-labels";
import type { MarketPost } from "@/features/marketplace/types/commodity";
import { listingFallback } from "@/features/marketplace/lib/fallback-images";
import { FallbackImage } from "@/shared/components/ui/fallback-image";

/** Photos, save and share actions, and the listing's headline. */
export function OfferGallery({ post, title }: { post: MarketPost; title: string }) {
  const { savedIds, toggleSaved } = useSavedListings();
  // Saving listings is for signed-in traders.
  const canSave = useSignedIn();
  const saved = savedIds.includes(post.id);
  const [selectedImage, setSelectedImage] = useState(post.imageUrl ?? "");
  const [shareFeedback, setShareFeedback] = useState("Share");
  const galleryImages = post.imageUrl ? [post.imageUrl] : [];
  const onSave = () => toggleSaved(post.id);

  useEffect(() => {
    setSelectedImage(post.imageUrl ?? "");
  }, [post.id, post.imageUrl]);

  const onShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareFeedback("Copied");
      window.setTimeout(() => setShareFeedback("Share"), 1800);
    } catch {
      setShareFeedback("Copy failed");
    }
  };

  return (
    <section>
      <div className="relative h-72 overflow-hidden rounded-2xl bg-t-bg shadow-sm sm:h-96 lg:h-[27rem]">
        <FallbackImage
          src={selectedImage || null}
          fallback={listingFallback(post)}
          alt={title}
          loading="eager"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-4">
          <div className="flex gap-2">
            <span className="rounded-full bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-900">
              {post.intent === "buy" ? "Buy request" : "Sell offer"}
            </span>
          </div>
          <div className="flex gap-2">
            {canSave && (
              <button
                type="button"
                aria-label={saved ? "Remove saved listing" : "Save listing"}
                aria-pressed={saved}
                onClick={onSave}
                className="ank-btn grid h-10 w-10 place-items-center rounded-full bg-white text-t-ink shadow-sm"
              >
                <Bookmark className={`h-4 w-4 ${saved ? "fill-t-primary text-t-primary" : ""}`} />
              </button>
            )}
            <button
              type="button"
              aria-label={shareFeedback === "Share" ? "Copy listing link" : shareFeedback}
              title={shareFeedback}
              onClick={() => void onShare()}
              className="ank-btn grid h-10 w-10 place-items-center rounded-full bg-white text-t-ink shadow-sm"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>
        </div>
        <span className="absolute bottom-3 right-3 rounded-full bg-slate-950/75 px-3 py-1.5 text-xs font-semibold text-white">
          {galleryImages.length
            ? `${galleryImages.indexOf(selectedImage) + 1} / ${galleryImages.length}`
            : "No photos"}
        </span>
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Product images">
        {galleryImages.map((image, index) => (
          <button
            type="button"
            key={image}
            onClick={() => setSelectedImage(image)}
            aria-label={`View product image ${index + 1}`}
            aria-pressed={selectedImage === image}
            className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 ${selectedImage === image ? "border-t-primary" : "border-transparent"}`}
          >
            <img
              src={image}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </button>
        ))}
      </div>
      <div className="mt-5">
        <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-t-ink sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 text-sm font-medium text-t-muted">
          {gradeDisplay(post.grade)} · {processLabel(post.process)} ·{" "}
          {categoryLabel(post.categoryId)}
        </p>
        {post.description && (
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-t-muted sm:text-base">
            {post.description}
          </p>
        )}
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {shareFeedback === "Share" ? "" : shareFeedback}
      </span>
    </section>
  );
}
