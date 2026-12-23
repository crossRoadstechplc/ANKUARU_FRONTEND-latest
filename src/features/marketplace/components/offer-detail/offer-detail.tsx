import { useSignedIn } from "@/features/auth/hooks/use-session";
import { SignInLink } from "@/features/auth/components/sign-in-link";
import { openSignIn } from "@/features/auth/stores/sign-in-modal-store";
import { Link, useLocation, useRouter } from "@tanstack/react-router";
import {
  ArrowLeft,
  BadgeCheck,
  ArrowRight,
  Heart,
  ShieldCheck,
  Lock,
  MapPin,
  MessageCircle,
  Share2,
  ZoomIn,
} from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";

import { useSession } from "@/features/auth/hooks/use-session";
import { ListingPhotoCard } from "@/features/marketplace/components/simple-home/listing-photo-card";
import { useSimilarPosts } from "@/features/marketplace/hooks/use-listing-lookups";
import { useIsNewListing } from "@/features/marketplace/hooks/use-market-posts";
import { NewRibbon } from "@/features/marketplace/components/new-ribbon";
import { useSavedListings } from "@/features/marketplace/hooks/use-saved-listings";
import { maskPrice, useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import { listingFallback } from "@/features/marketplace/lib/fallback-images";
import {
  categoryLabel,
  formatPostedAt,
  formatPrice,
  gradeDisplay,
  processLabel,
  regionLabel,
  transactionLabel,
} from "@/features/marketplace/lib/commodity-labels";
import { token, track, trackOncePerPage } from "@/shared/lib/analytics";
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
  const [profileOpen, setProfileOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  // Stays mounted after the first open so the dialog can animate closed.
  const [contactUsed, setContactUsed] = useState(false);
  const [verificationRequired, setVerificationRequired] = useState(false);
  const { showPrices, locked } = useShowPrices();
  const { savedIds, toggleSaved } = useSavedListings();
  // Saving listings is for signed-in traders.
  const canSave = useSignedIn();
  const saved = savedIds.includes(post.id);
  const similar = useSimilarPosts(post);
  const { status, user } = useSession();
  const router = useRouter();
  const fromBrowse = useLocation({ select: (location) => location.state.fromBrowse === true });
  const title =
    post.grade != null ? `${post.productName} ${gradeDisplay(post.grade)}` : post.productName;
  const primaryLabel = post.intent === "buy" ? "Submit a quotation" : "Contact seller";
  const canContact = status === "signed-in" && !!user?.verified && !!user.phone_verified;
  const contactLabel = canContact
    ? primaryLabel
    : status === "signed-in"
      ? `Verify to contact ${post.intent === "buy" ? "buyer" : "seller"}`
      : `Sign in to contact ${post.intent === "buy" ? "buyer" : "seller"}`;
  const location = post.region ? `${regionLabel(post.region)}, Ethiopia` : "Ethiopia";
  /** Says what contacting needs before the click, not after it. */
  const contactHint = canContact
    ? undefined
    : status === "signed-in"
      ? "Verify your phone and ID to contact traders."
      : "Sign in to contact traders. It's free and takes a minute.";

  // One view per listing page; catalog keys only (product names can be free text).
  useEffect(() => {
    trackOncePerPage(post.id, "view_item", {
      listing_intent: post.intent,
      item_category: token(post.categoryId),
      items: [
        {
          item_id: post.id,
          item_name: token(post.productId),
          item_category: token(post.categoryId),
          item_category2: token(post.productId),
          item_variant: post.intent,
        },
      ],
    });
  }, [post.id, post.intent, post.categoryId, post.productId]);

  /** Contacting a trader needs an account; guests sign in and come back here. */
  const contact = () => {
    const clicked = { listing_intent: post.intent, item_category: token(post.categoryId) };
    if (canContact) {
      track("contact_click", { ...clicked, outcome: "form" });
      setContactUsed(true);
      setContactOpen(true);
      return;
    }
    if (status === "signed-in") {
      track("contact_click", { ...clicked, outcome: "needs_verification" });
      setVerificationRequired(true);
      return;
    }
    track("contact_click", { ...clicked, outcome: "needs_sign_in" });
    // Sign in over this listing and stay on it.
    openSignIn("contact");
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
        className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-t-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to marketplace
      </Link>
      <div className="h-2 sm:hidden" aria-hidden />

      <nav
        aria-label="Breadcrumb"
        className="mb-5 mt-2 hidden flex-wrap items-center gap-2 text-sm text-t-muted sm:flex"
      >
        <Link to="/explore/offers" search={true} className="hover:text-t-primary">
          Marketplace
        </Link>
        <span aria-hidden>/</span>
        <Link
          to="/explore/offers"
          search={{ category: post.categoryId }}
          className="hover:text-t-primary"
        >
          {categoryLabel(post.categoryId)}
        </Link>
        <span aria-hidden>/</span>
        <span aria-current="page">{post.productName}</span>
      </nav>
      <div className="grid items-start gap-5 sm:gap-8 lg:grid-cols-[1.08fr_1fr] lg:gap-10">
        <ListingPhoto post={post} title={title} />

        <section
          aria-labelledby="listing-title"
          className="relative z-10 -mx-4 -mt-10 rounded-t-[28px] bg-t-surface px-4 pt-5 shadow-[0_-12px_24px_-16px_rgba(0,0,0,0.3)] sm:mx-0 sm:mt-0 sm:rounded-none sm:bg-transparent sm:px-0 sm:pt-0 sm:shadow-none"
        >
          <div className="hidden flex-wrap items-center gap-2 sm:flex">
            <span className="rounded-full bg-t-soft px-3 py-1 text-sm font-semibold text-t-primary">
              {post.intent === "sell" ? "For sale" : "Wanted"}
            </span>
            <span className="mx-1 h-4 w-px bg-t-border" aria-hidden />
            <span className="text-sm font-medium text-t-muted">
              {categoryLabel(post.categoryId)}
            </span>
            {post.status === "Closing Soon" && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                Closing soon
              </span>
            )}
          </div>
          <h1
            id="listing-title"
            className="mt-3 break-words font-display text-xl font-bold leading-tight tracking-tight text-t-ink sm:text-2xl"
          >
            {title}
          </h1>
          {post.productNameAm && (
            <p
              lang="am"
              className="mt-1 text-lg font-semibold leading-relaxed text-t-ink sm:text-xl"
            >
              {post.productNameAm}
            </p>
          )}
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-t-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4" aria-hidden />
              {location}
            </span>
            <span className="hidden items-center gap-1 sm:inline-flex">
              <span className="mr-1" aria-hidden>
                ·
              </span>
              Posted <time dateTime={post.postedAt}>{formatPostedAt(post.postedAt)}</time>
            </span>
          </p>

          <div className="mt-4 sm:mt-6">
            {post.intent === "buy" && <p className="mb-1 text-sm text-t-muted">Target price</p>}
            {locked ? (
              <SignInLink className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-t-primary px-4 py-2 text-sm font-semibold text-white shadow-[var(--ank-elev)] sm:inline-flex sm:min-h-11 sm:w-auto sm:rounded-lg sm:bg-t-soft sm:text-t-primary sm:shadow-none sm:hover:bg-t-primary sm:hover:text-white">
                <Lock className="size-4" aria-hidden />
                Become a member to see price
              </SignInLink>
            ) : (
              <p className="text-2xl font-bold tracking-tight text-t-ink sm:text-3xl">
                {maskPrice(
                  formatPrice(post.priceAmount, post.priceUnit, post.priceCurrency),
                  showPrices,
                )}
              </p>
            )}
            <p className="mt-2 hidden text-sm leading-relaxed text-t-muted sm:block sm:text-base">
              Contact the {post.intent === "buy" ? "buyer" : "seller"} for pricing and order
              details.
            </p>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 sm:gap-0 sm:divide-x sm:divide-t-border sm:border-y sm:border-t-border sm:py-4">
            <div className="rounded-2xl bg-t-bg/70 p-3 ring-1 ring-inset ring-t-border/70 sm:rounded-none sm:bg-transparent sm:p-0 sm:pr-5 sm:ring-0">
              <dt className="text-xs text-t-muted sm:text-sm">
                {post.packaging ? "Packaging" : "Quantity"}
              </dt>
              <dd className="mt-1 break-words text-base font-semibold text-t-ink">
                {post.packaging || quantityText(post)}
              </dd>
            </div>
            <div className="rounded-2xl bg-t-bg/70 p-3 ring-1 ring-inset ring-t-border/70 sm:rounded-none sm:bg-transparent sm:p-0 sm:pl-5 sm:ring-0">
              <dt className="text-xs text-t-muted sm:text-sm">
                {post.intent === "buy" ? "Needed from" : "Availability"}
              </dt>
              <dd className="mt-1 text-base font-semibold text-t-ink">
                {post.status === "Closed" || post.status === "Expired"
                  ? post.status
                  : post.availableFrom
                    ? formatPostedAt(post.availableFrom).split(",")[0]
                    : `Ask ${post.intent === "buy" ? "buyer" : "seller"}`}
              </dd>
            </div>
          </dl>

          <div className="mt-3 flex items-center gap-4 rounded-2xl bg-t-bg/70 p-3 ring-1 ring-inset ring-t-border/70 sm:mt-0 sm:rounded-none sm:bg-transparent sm:px-0 sm:py-4 sm:ring-0">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-t-soft text-xl font-bold text-t-primary">
              {post.displayName.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-semibold text-t-ink">
                <span className="truncate">{post.displayName}</span>
                {(post.verifiedSupplier || post.phoneVerified) && (
                  <BadgeCheck className="size-4 shrink-0 text-t-success" aria-label="Verified" />
                )}
              </p>
              <p className="mt-0.5 text-sm text-t-muted">
                {post.intent === "buy" ? "Buyer" : "Seller"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-xs font-semibold text-t-primary hover:underline sm:text-sm"
            >
              View profile <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>

          {contactHint && (
            <p className="hidden items-center gap-3 rounded-lg bg-t-bg px-4 py-3 text-sm text-t-muted md:flex">
              <ShieldCheck className="size-5 shrink-0 text-t-primary" aria-hidden />
              {contactHint}
            </p>
          )}
          <button
            type="button"
            onClick={contact}
            onPointerEnter={() => void loadInquiryDialog()}
            onFocus={() => void loadInquiryDialog()}
            className="mt-4 hidden min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-t-primary px-4 py-3 font-semibold text-white md:inline-flex transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
          >
            <MessageCircle className="size-5" aria-hidden />
            {contactLabel}
          </button>
          <div className={cn("mt-1 grid grid-cols-1 gap-3 md:mt-3", canSave && "md:grid-cols-2")}>
            {canSave && (
              <button
                type="button"
                aria-pressed={saved}
                aria-label={saved ? "Remove from saved" : "Save listing"}
                onClick={() => toggleSaved(post.id, post.categoryId)}
                className={cn(
                  "hidden min-h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors md:inline-flex focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary",
                  saved
                    ? "border-t-primary bg-t-soft text-t-primary"
                    : "border-t-border text-t-ink hover:border-t-primary hover:text-t-primary",
                )}
              >
                <Heart className={cn("size-5", saved && "fill-current")} aria-hidden />
                {saved ? "Saved" : "Save"}
              </button>
            )}
            <ShareButton />
          </div>
        </section>
      </div>

      <section className="mt-5 rounded-3xl bg-t-bg/70 p-4 ring-1 ring-inset ring-t-border/70 sm:mt-10 sm:rounded-none sm:border-t sm:border-t-border sm:bg-transparent sm:p-0 sm:pt-5 sm:ring-0">
        <h2 className="font-display text-xl font-bold text-t-ink sm:text-2xl">
          About
          <span className="hidden sm:inline"> this product</span>
        </h2>
        <p className="mt-2 line-clamp-3 max-w-3xl text-sm leading-relaxed text-t-muted sm:mt-3 sm:line-clamp-none sm:text-base">
          {post.description ??
            `Contact the ${post.intent === "buy" ? "buyer" : "seller"} for full specifications, available quantities and delivery options.`}
        </p>
        {details(post).length > 0 && (
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:mt-5 sm:gap-x-8 sm:gap-y-4 lg:grid-cols-3">
            {details(post).map((d) => (
              <div
                key={d.label}
                className={cn(
                  "min-w-0 flex-col gap-0.5 rounded-xl bg-t-surface p-2.5 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-1.5 sm:bg-transparent sm:p-0",
                  // Phones: the trade specs only; category and location are above, the reference is for desktop.
                  MOBILE_SPECS.has(d.label) ? "flex" : "hidden sm:flex",
                )}
              >
                <dt className="text-xs font-semibold text-t-muted sm:text-sm">
                  {d.label}
                  <span className="hidden sm:inline">:</span>
                </dt>
                <dd className="break-words text-sm font-medium text-t-ink sm:font-normal">
                  {d.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <p className="mt-5 hidden border-t border-t-border pt-3 text-xs italic text-t-muted sm:block">
        Product details are provided by the {post.intent === "buy" ? "buyer" : "seller"}.
      </p>

      {similar.length > 0 && (
        <section className="mt-10 sm:mt-16">
          <h2 className="font-display text-xl font-bold text-t-ink sm:text-2xl">
            You may also like
          </h2>
          <div className="mt-4 grid gap-4 sm:mt-6 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {similar.map((p, index) => (
              // Phones show two; the rest from tablets up.
              <div key={p.id} className={index >= 2 ? "hidden sm:block" : undefined}>
                <ListingPhotoCard
                  post={p}
                  size="compact"
                  showPrices={showPrices}
                  saved={savedIds.includes(p.id)}
                  onToggleSave={toggleSaved}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <MobileActionBar
        postId={post.id}
        categoryId={post.categoryId}
        primaryLabel={contactLabel}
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
      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent className="theme-digital max-w-md border-t-border bg-t-surface">
          <DialogHeader>
            <DialogTitle>{post.displayName}</DialogTitle>
            <DialogDescription>
              {post.intent === "buy" ? "Buyer" : "Seller"} · {location}
            </DialogDescription>
          </DialogHeader>
          <dl className="space-y-3 text-sm text-t-ink">
            <div>
              <dt className="text-t-muted">Verification</dt>
              <dd>
                {post.verifiedSupplier
                  ? "Verified supplier"
                  : post.phoneVerified
                    ? "Phone verified"
                    : "Not verified"}
              </dd>
            </div>
            {post.memberSince && (
              <div>
                <dt className="text-t-muted">Member since</dt>
                <dd>{post.memberSince}</dd>
              </div>
            )}
            {post.responseTime && (
              <div>
                <dt className="text-t-muted">Response time</dt>
                <dd>{post.responseTime}</dd>
              </div>
            )}
            {post.activeListings != null && (
              <div>
                <dt className="text-t-muted">Active listings</dt>
                <dd>{post.activeListings}</dd>
              </div>
            )}
          </dl>
        </DialogContent>
      </Dialog>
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

/** The specs worth a phone's space: what the product is and how it trades. */
const MOBILE_SPECS = new Set(["Grade", "Processing", "Trade type", "Packaging"]);

function quantityText(post: MarketPost) {
  return post.quantityValue != null && post.quantityUnit
    ? `${post.quantityValue} ${post.quantityUnit}`
    : post.quantity || `Ask ${post.intent === "buy" ? "buyer" : "seller"}`;
}

/** Only the facts the trader actually gave; nothing is filled in for them. */
function details(post: MarketPost): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [
    { label: "Category", value: categoryLabel(post.categoryId) },
    {
      label: "Location",
      value: post.region ? `${regionLabel(post.region)}, Ethiopia` : "Ethiopia",
    },
  ];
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
  const isNew = useIsNewListing(post.id);
  const [failed, setFailed] = useState<string[]>([]);
  const [zoomOpen, setZoomOpen] = useState(false);
  const own = post.imageUrl && !failed.includes(post.imageUrl) ? post.imageUrl : undefined;
  const fallback = listingFallback(post);
  const photo = own ?? (fallback && !failed.includes(fallback) ? fallback : undefined);
  return (
    <div>
      <div className="group relative -mx-4 aspect-[4/3] overflow-hidden bg-t-soft sm:mx-0 sm:aspect-[16/10] sm:rounded-3xl">
        {photo ? (
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label="Enlarge product image"
            className="block h-full w-full cursor-zoom-in"
          >
            <img
              key={photo}
              src={photo}
              alt={own ? title : ""}
              onError={() => setFailed((list) => [...list, photo])}
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-300 group-hover:bg-black/20">
              <span className="grid h-12 w-12 scale-75 place-items-center rounded-full bg-white/90 text-t-ink opacity-0 shadow-lg transition-all duration-300 group-hover:scale-100 group-hover:opacity-100">
                <ZoomIn className="size-5" aria-hidden />
              </span>
            </span>
          </button>
        ) : (
          <div className="grid h-full place-items-center bg-t-soft text-9xl opacity-70" aria-hidden>
            <CategoryGlyph id={post.categoryId} tinted />
          </div>
        )}
        {isNew && <NewRibbon />}
        {/* Phones: what it is, over the photo (the info sheet below covers its foot). */}
        <div className="pointer-events-none absolute inset-x-4 bottom-14 flex flex-wrap items-center gap-2 sm:hidden">
          <span
            className={cn(
              "rounded-full px-3 py-1 text-xs font-bold shadow-sm",
              post.intent === "sell" ? "bg-t-primary text-white" : "bg-t-cta text-white",
            )}
          >
            {post.intent === "sell" ? "For sale" : "Wanted"}
          </span>
          <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-t-ink shadow-sm backdrop-blur">
            {categoryLabel(post.categoryId)}
          </span>
          {post.status === "Closing Soon" && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 shadow-sm">
              Closing soon
            </span>
          )}
        </div>
      </div>
      {own && (
        <div className="mt-3 hidden gap-3 sm:flex" aria-label="Product images">
          <button
            type="button"
            aria-label="View product image 1"
            onClick={() => setZoomOpen(true)}
            className="size-18 overflow-hidden rounded-lg border-2 border-t-primary bg-t-bg p-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
          >
            <img
              src={own}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full rounded object-cover"
            />
          </button>
        </div>
      )}
      <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
        <DialogContent className="theme-digital flex max-h-dvh max-w-[min(95vw,72rem)] flex-col gap-0 overflow-hidden rounded-2xl border-0 bg-black p-0 shadow-2xl">
          <div className="relative flex-1 overflow-hidden">
            {photo && (
              <img
                src={photo}
                alt={own ? title : "Example category photo"}
                loading="lazy"
                decoding="async"
                className="max-h-[85dvh] w-full object-contain"
              />
            )}
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close image"
              className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80"
            >
              <span className="text-lg leading-none" aria-hidden>
                ✕
              </span>
            </button>
          </div>
          <div className="shrink-0 bg-black/80 px-5 py-3">
            <p className="text-sm font-semibold text-white">{title}</p>
            <p className="text-xs text-white/60">
              {own ? "Product photo" : "Example category photo"}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ShareButton() {
  const [feedback, setFeedback] = useState("Share");
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setFeedback("Link copied");
    } catch {
      setFeedback("Copy failed");
    }
    window.setTimeout(() => setFeedback("Share"), 1800);
  };
  return (
    <button
      type="button"
      aria-label={feedback === "Share" ? "Copy link" : feedback}
      onClick={() => void share()}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-t-border px-4 text-sm font-semibold text-t-ink transition-colors hover:border-t-primary hover:text-t-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
    >
      <Share2 className="size-5" aria-hidden />
      <span role="status" aria-live="polite">
        {feedback}
      </span>
    </button>
  );
}
