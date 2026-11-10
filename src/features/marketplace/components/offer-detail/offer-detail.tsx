import { Link, useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Clock3,
  Heart,
  Info,
  Lock,
  MapPin,
  MessageCircle,
  Share2,
} from "lucide-react";
import { lazy, Suspense, useState } from "react";

import { useSession } from "@/features/auth/hooks/use-session";
import { ListingPhotoCard } from "@/features/marketplace/components/simple-home/listing-photo-card";
import { getSimilarPosts } from "@/features/marketplace/data/market-posts";
import { useMarketPosts } from "@/features/marketplace/hooks/use-market-posts";
import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import { maskPrice, useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import { CATEGORY_PHOTO } from "@/features/marketplace/lib/category-emoji";
import {
  categoryLabel,
  formatPostedAgo,
  formatPostedAt,
  formatPrice,
  formatQuantity,
  gradeDisplay,
  processLabel,
  productLabel,
  regionLabel,
  transactionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import { cn } from "@/shared/lib/utils";
import type { MarketPost } from "@/features/marketplace/types/commodity";

import { MobileActionBar } from "./mobile-action-bar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { CategoryGlyph } from "@/features/marketplace/components/category-icon";

// The inquiry form (with its form libraries) loads only when someone is about
// to contact the trader: on hover or focus of a contact button, or on click.
const loadInquiryDialog = () => import("./inquiry-dialog");
const InquiryDialog = lazy(() =>
  loadInquiryDialog().then((module) => ({ default: module.InquiryDialog })),
);

/** A listing's page, kept simple: photo, price, one clear action, the details, similar listings. */
export function OfferDetail({ post }: { post: MarketPost }) {
  const [contactOpen, setContactOpen] = useState(false);
  // Stays mounted after the first open so the dialog can animate closed.
  const [contactUsed, setContactUsed] = useState(false);
  const [verificationRequired, setVerificationRequired] = useState(false);
  const { showPrices, locked } = useShowPrices();
  const { savedIds, toggleSaved } = useSavedListings();
  const saved = savedIds.includes(post.id);
  const similar = getSimilarPosts(useMarketPosts().posts, post);
  const { status, user } = useSession();
  const navigate = useNavigate();
  const router = useRouter();
  const fromBrowse = useLocation({ select: (location) => location.state.fromBrowse === true });
  const title =
    post.grade != null ? `${post.productName} ${gradeDisplay(post.grade)}` : productLabel(post);
  const primaryLabel = post.intent === "buy" ? "Submit a quotation" : "Contact seller";
  const canContact = status === "signed-in" && !!user?.verified && !!user.phone_verified;
  /** Says what contacting needs before the click, not after it. */
  const contactHint = canContact
    ? undefined
    : status === "signed-in"
      ? "Verify your phone and ID to contact traders."
      : "Sign in to contact traders. It's free and takes a minute.";

  /** Contacting a trader needs an account; guests sign in and come back here. */
  const contact = () => {
    if (canContact) {
      setContactUsed(true);
      setContactOpen(true);
      return;
    }
    if (status === "signed-in") {
      setVerificationRequired(true);
      return;
    }
    const next =
      typeof window === "undefined"
        ? "/login"
        : `${window.location.pathname}${window.location.search}`;
    void navigate({ to: "/login", search: { next } });
  };

  return (
    <div className="pb-28 md:pb-8">
      <Link
        to="/explore/offers"
        // Keeps the visitor's filters, sort and page.
        search={true}
        onClick={(event) => {
          // Opened from the results: step back in history so the results list
          // also returns to where the visitor was scrolled.
          if (fromBrowse && router.history.canGoBack()) {
            event.preventDefault();
            router.history.back();
          }
        }}
        className="mb-5 inline-flex min-h-10 items-center gap-2 rounded-full border border-t-border bg-t-surface px-4 text-sm font-semibold text-t-ink transition-colors hover:border-t-primary hover:text-t-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to market
      </Link>

      <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_1fr] lg:gap-8">
        <ListingPhoto post={post} title={title} />

        <section aria-labelledby="listing-title">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-t-cta px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
              {post.intent === "sell" ? "For sale" : "Wanted"}
            </span>
            <span className="rounded-full bg-t-soft px-3 py-1 text-xs font-semibold text-t-primary">
              <CategoryGlyph id={post.categoryId} /> {categoryLabel(post.categoryId)}
            </span>
            {post.status === "Closing Soon" && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                Closing soon
              </span>
            )}
          </div>
          <h1
            id="listing-title"
            className="mt-4 font-display text-3xl font-bold leading-tight text-t-ink sm:text-4xl"
          >
            {title}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-t-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4" aria-hidden />
              {post.region ? `${regionLabel(post.region)}, Ethiopia` : "Ethiopia"}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock3 className="h-4 w-4" aria-hidden />
              Posted {formatPostedAgo(post.postedAt)}
            </span>
          </p>

          <div className="mt-6 rounded-3xl border border-t-border bg-t-surface p-6 shadow-[var(--ank-elev)]">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">
                  {post.intent === "buy" ? "Target price" : "Price"}
                </p>
                {locked ? (
                  <Link
                    to="/login"
                    search={{
                      next:
                        typeof window === "undefined"
                          ? "/explore/offers"
                          : `${window.location.pathname}${window.location.search}`,
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-t-soft px-4 py-2 text-sm font-semibold text-t-primary hover:bg-t-primary hover:text-white"
                  >
                    <Lock className="h-4 w-4" aria-hidden />
                    Sign in to see price
                  </Link>
                ) : (
                  <p className="mt-1 text-4xl font-extrabold tracking-tight text-t-ink">
                    {maskPrice(
                      formatPrice(post.priceAmount, post.priceUnit, post.priceCurrency),
                      showPrices,
                    )}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold uppercase tracking-wide text-t-muted">
                  {post.intent === "buy" ? "Wanted" : "Available"}
                </p>
                <p className="mt-1 text-xl font-bold text-t-ink">{quantityText(post)}</p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-t-bg p-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-t-primary text-lg font-bold text-white">
                {post.displayName.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1 truncate font-semibold text-t-ink">
                  {post.displayName}
                  {(post.verifiedSupplier || post.phoneVerified) && (
                    <BadgeCheck className="h-4 w-4 shrink-0 text-t-success" aria-label="Verified" />
                  )}
                </p>
                <p className="text-xs text-t-muted">
                  {post.intent === "buy" ? "Buyer" : "Seller"}
                  {post.responseTime ? ` · Replies ${post.responseTime}` : ""}
                  {post.memberSince ? ` · Member since ${post.memberSince}` : ""}
                </p>
              </div>
            </div>

            {contactHint && (
              <p className="mt-4 flex items-start gap-2 text-xs text-t-muted">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-t-primary" aria-hidden />
                {contactHint}
              </p>
            )}
            <div className="mt-5 hidden gap-3 md:flex">
              <button
                type="button"
                onClick={contact}
                onPointerEnter={() => void loadInquiryDialog()}
                onFocus={() => void loadInquiryDialog()}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-t-cta px-6 font-semibold text-white shadow-lg transition-transform hover:scale-[1.02]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
                {primaryLabel}
              </button>
              <button
                type="button"
                aria-pressed={saved}
                aria-label={saved ? "Remove from saved" : "Save listing"}
                onClick={() => toggleSaved(post.id)}
                className={cn(
                  "grid h-12 w-12 place-items-center rounded-full border transition-colors",
                  saved
                    ? "border-t-cta bg-t-cta text-white"
                    : "border-t-border text-t-ink hover:border-t-primary",
                )}
              >
                <Heart className={cn("h-5 w-5", saved && "fill-current")} aria-hidden />
              </button>
              <ShareButton />
            </div>
          </div>
        </section>
      </div>

      <section className="mt-10 rounded-3xl border border-t-border bg-t-surface p-6 sm:p-8">
        <h2 className="font-display text-2xl font-bold text-t-ink">About this product</h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-t-muted">
          {post.description ??
            `Contact the ${post.intent === "buy" ? "buyer" : "seller"} for full specifications.`}
        </p>
        {details(post).length > 0 && (
          <dl className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {details(post).map((d) => (
              <div key={d.label} className="rounded-2xl bg-t-bg px-4 py-3">
                <dt className="text-xs text-t-muted">{d.label}</dt>
                <dd className="mt-0.5 font-semibold text-t-ink">{d.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {similar.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-t-ink">You may also like</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((p) => (
              <ListingPhotoCard
                key={p.id}
                post={p}
                size="compact"
                showPrices={showPrices}
                saved={savedIds.includes(p.id)}
                onToggleSave={toggleSaved}
              />
            ))}
          </div>
        </section>
      )}

      <MobileActionBar
        postId={post.id}
        primaryLabel={primaryLabel}
        contactHint={contactHint}
        onContact={contact}
        onContactIntent={loadInquiryDialog}
      />
      {contactUsed && (
        <Suspense fallback={null}>
          <InquiryDialog
            post={post}
            title={primaryLabel}
            open={contactOpen}
            onOpenChange={setContactOpen}
          />
        </Suspense>
      )}
      <Dialog open={verificationRequired} onOpenChange={setVerificationRequired}>
        <DialogContent className="theme-digital max-w-md border-t-border bg-t-surface">
          <DialogHeader>
            <DialogTitle>Verify before contacting traders</DialogTitle>
            <DialogDescription>
              Registered users can prepare listings. Verify your phone and individual identity to
              submit RFQs and negotiate.
            </DialogDescription>
          </DialogHeader>
          <Link
            to="/dashboard/profile"
            className="ank-btn inline-flex min-h-11 items-center justify-center rounded-xl bg-t-primary px-4 text-sm font-semibold text-white"
          >
            Open verification
          </Link>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function quantityText(post: MarketPost) {
  return post.quantityValue != null && post.quantityUnit
    ? `${post.quantityValue} ${post.quantityUnit}`
    : formatQuantity(post);
}

/** Only the facts the trader actually gave; nothing is filled in for them. */
function details(post: MarketPost): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  if (post.grade) out.push({ label: "Grade", value: gradeDisplay(post.grade) });
  if (post.process) out.push({ label: "Processing", value: processLabel(post.process) });
  if (post.transaction)
    out.push({ label: "Trade type", value: transactionLabel(post.transaction) });
  if (post.packaging) out.push({ label: "Packaging", value: post.packaging });
  if (post.availableFrom)
    out.push({
      label: post.intent === "buy" ? "Needed from" : "Available from",
      value: formatPostedAt(post.availableFrom).split(",")[0] ?? post.availableFrom,
    });
  out.push({ label: "Reference", value: post.reference });
  return out;
}

function ListingPhoto({ post, title }: { post: MarketPost; title: string }) {
  const [failed, setFailed] = useState<string[]>([]);
  const own = post.imageUrl && !failed.includes(post.imageUrl) ? post.imageUrl : undefined;
  const fallback = CATEGORY_PHOTO[post.categoryId];
  const photo = own ?? (fallback && !failed.includes(fallback) ? fallback : undefined);
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-gradient-to-br from-t-soft to-t-bg shadow-[var(--ank-elev)]">
      {photo ? (
        <img
          key={photo}
          src={photo}
          alt={own ? title : ""}
          onError={() => setFailed((list) => [...list, photo])}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="grid h-full place-items-center text-9xl opacity-70" aria-hidden>
          <CategoryGlyph id={post.categoryId} tinted />
        </div>
      )}
      {!own && photo && (
        <span className="absolute bottom-4 right-4 rounded-md bg-black/50 px-2 py-0.5 text-xs text-white/90 backdrop-blur">
          Example photo
        </span>
      )}
    </div>
  );
}

function ShareButton() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={copied ? "Link copied" : "Copy link"}
      onClick={() => {
        void navigator.clipboard?.writeText(window.location.href).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        });
      }}
      className="relative grid h-12 w-12 place-items-center rounded-full border border-t-border text-t-ink transition-colors hover:border-t-primary"
    >
      <Share2 className="h-5 w-5" aria-hidden />
      {copied && (
        <span className="absolute -top-9 whitespace-nowrap rounded-md bg-t-ink px-2 py-1 text-xs text-white">
          Link copied
        </span>
      )}
    </button>
  );
}
