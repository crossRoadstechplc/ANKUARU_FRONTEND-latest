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
  formatAvailableDate,
  formatPostedAt,
  formatPrice,
  gradeDisplay,
  processLabel,
  regionLabel,
  transactionLabel,
  unitLabel,
} from "@/features/marketplace/lib/commodity-labels";
import { token, track, trackOncePerPage } from "@/shared/lib/analytics";
import { cn } from "@/shared/lib/utils";
import type { MarketPost } from "@/features/marketplace/types/commodity";

import { MobileActionBar } from "./mobile-action-bar";
import { useQuotationAction } from "@/features/negotiation/components/listing-quotation-action";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { CategoryGlyph } from "@/features/marketplace/components/category-icon";
import { translate, formatNumber } from "@/shared/i18n/translate";
import type { MessageKey } from "@/shared/i18n/use-language";
import { useLanguage } from "@/shared/i18n/use-language";

// The inquiry form (with its form libraries) loads only when someone is about
// to contact the trader: on hover or focus of a contact button, or on click.
const loadInquiryDialog = () => import("./inquiry-dialog");
const InquiryDialog = lazy(() =>
  loadInquiryDialog().then((module) => ({ default: module.InquiryDialog })),
);

/** A listing's page, kept simple: photo, price, one clear action, the details, similar listings. */
export function OfferDetail({ post }: { post: MarketPost }) {
  const { t } = useLanguage();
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
  const primaryLabel = t(post.intent === "buy" ? "offer.submitQuotation" : "offer.contactSeller");
  const canContact = status === "signed-in" && !!user?.verified && !!user.phone_verified;
  const contactLabel = canContact
    ? primaryLabel
    : status === "signed-in"
      ? t(post.intent === "buy" ? "offer.verifyToContactBuyer" : "offer.verifyToContactSeller")
      : t(post.intent === "buy" ? "offer.signInToContactBuyer" : "offer.signInToContactSeller");
  const location = locationText(post);
  /** Says what contacting needs before the click, not after it. */
  const contactHint = canContact
    ? undefined
    : status === "signed-in"
      ? t("offer.hintVerify")
      : t("offer.hintSignIn");
  // On a buy request, a verified trader's button follows their quotation: submit, edit, view, or why not.
  const quotation = useQuotationAction(post, canContact);
  const actionLabel = quotation?.label ?? contactLabel;
  const actionHint = quotation?.hint ?? contactHint;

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
        {t("offer.backToMarket")}
      </Link>
      <div className="h-2 sm:hidden" aria-hidden />

      <nav
        aria-label={t("crumb.label")}
        className="mb-5 mt-2 hidden flex-wrap items-center gap-2 text-sm text-t-muted sm:flex"
      >
        <Link to="/explore/offers" search={true} className="hover:text-t-primary">
          {t("offer.marketplace")}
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
              {t(post.intent === "sell" ? "offer.forSale" : "offer.wanted")}
            </span>
            <span className="mx-1 h-4 w-px bg-t-border" aria-hidden />
            <span className="text-sm font-medium text-t-muted">
              {categoryLabel(post.categoryId)}
            </span>
            {post.status === "Closing Soon" && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                {t("offer.closingSoon")}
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
              <time dateTime={post.postedAt}>
                {t("offer.posted", { date: formatPostedAt(post.postedAt) })}
              </time>
            </span>
          </p>

          <div className="mt-4 sm:mt-6">
            {post.intent === "buy" && <p className="mb-1 text-sm text-t-muted">{t("offer.targetPrice")}</p>}
            {locked ? (
              <SignInLink className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-t-primary px-4 py-2 text-sm font-semibold text-white shadow-[var(--ank-elev)] sm:inline-flex sm:min-h-11 sm:w-auto sm:rounded-lg sm:bg-t-soft sm:text-t-primary sm:shadow-none sm:hover:bg-t-primary sm:hover:text-white">
                <Lock className="size-4" aria-hidden />
                {t("card.priceLocked")}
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
              {t(post.intent === "buy" ? "offer.contactBuyerPricing" : "offer.contactSellerPricing")}
            </p>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 sm:gap-0 sm:divide-x sm:divide-t-border sm:border-y sm:border-t-border sm:py-4">
            <div className="rounded-2xl bg-t-bg/70 p-3 ring-1 ring-inset ring-t-border/70 sm:rounded-none sm:bg-transparent sm:p-0 sm:pr-5 sm:ring-0">
              <dt className="text-xs text-t-muted sm:text-sm">
                {t(post.packaging ? "offer.packaging" : "offer.quantity")}
              </dt>
              <dd className="mt-1 break-words text-base font-semibold text-t-ink">
                {post.packaging || quantityText(post)}
              </dd>
            </div>
            <div className="rounded-2xl bg-t-bg/70 p-3 ring-1 ring-inset ring-t-border/70 sm:rounded-none sm:bg-transparent sm:p-0 sm:pl-5 sm:ring-0">
              <dt className="text-xs text-t-muted sm:text-sm">
                {t(post.intent === "buy" ? "offer.neededFrom" : "offer.availability")}
              </dt>
              <dd className="mt-1 text-base font-semibold text-t-ink">
                {post.status === "Closed" || post.status === "Expired"
                  ? t(`status.${post.status}`)
                  : post.availableFrom
                    ? formatAvailableDate(post.availableFrom)
                    : t(post.intent === "buy" ? "offer.askBuyer" : "offer.askSeller")}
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
                  <BadgeCheck className="size-4 shrink-0 text-t-success" aria-label={t("card.verified")} />
                )}
              </p>
              <p className="mt-0.5 text-sm text-t-muted">
                {t(post.intent === "buy" ? "common.buyer" : "common.seller")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-xs font-semibold text-t-primary hover:underline sm:text-sm"
            >
              {t("offer.viewProfile")} <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>

          {actionHint && (
            <p className="hidden items-center gap-3 rounded-lg bg-t-bg px-4 py-3 text-sm text-t-muted md:flex">
              <ShieldCheck className="size-5 shrink-0 text-t-primary" aria-hidden />
              {actionHint}
            </p>
          )}
          <button
            type="button"
            onClick={quotation ? quotation.onClick : contact}
            disabled={quotation?.disabled}
            onPointerEnter={() => void loadInquiryDialog()}
            onFocus={() => void loadInquiryDialog()}
            className="mt-4 hidden min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-t-primary px-4 py-3 font-semibold text-white md:inline-flex transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:brightness-100"
          >
            <MessageCircle className="size-5" aria-hidden />
            {actionLabel}
          </button>
          {quotation && (quotation.countText || (quotation.canAsk && !quotation.disabled)) && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
              {quotation.countText && <span className="text-t-muted">{quotation.countText}</span>}
              {quotation.canAsk && !quotation.disabled && (
                <button
                  type="button"
                  onClick={contact}
                  className="ml-auto min-h-11 font-semibold text-t-primary hover:underline"
                >
                  {t("quote.action.askQuestion")}
                </button>
              )}
            </div>
          )}
          <div className={cn("mt-1 grid grid-cols-1 gap-3 md:mt-3", canSave && "md:grid-cols-2")}>
            {canSave && (
              <button
                type="button"
                aria-pressed={saved}
                aria-label={t(saved ? "offer.removeSaved" : "offer.saveListing")}
                onClick={() => toggleSaved(post.id, post.categoryId)}
                className={cn(
                  "hidden min-h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors md:inline-flex focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary",
                  saved
                    ? "border-t-primary bg-t-soft text-t-primary"
                    : "border-t-border text-t-ink hover:border-t-primary hover:text-t-primary",
                )}
              >
                <Heart className={cn("size-5", saved && "fill-current")} aria-hidden />
                {t(saved ? "card.saved" : "card.save")}
              </button>
            )}
            <ShareButton />
          </div>
        </section>
      </div>

      <section className="mt-5 rounded-3xl bg-t-bg/70 p-4 ring-1 ring-inset ring-t-border/70 sm:mt-10 sm:rounded-none sm:border-t sm:border-t-border sm:bg-transparent sm:p-0 sm:pt-5 sm:ring-0">
        <h2 className="font-display text-xl font-bold text-t-ink sm:text-2xl">
          <span className="sm:hidden">{t("offer.about")}</span>
          <span className="hidden sm:inline">{t("offer.aboutProduct")}</span>
        </h2>
        <p className="mt-2 line-clamp-3 max-w-3xl text-sm leading-relaxed text-t-muted sm:mt-3 sm:line-clamp-none sm:text-base">
          {post.description ??
            t(post.intent === "buy" ? "offer.contactBuyerSpecs" : "offer.contactSellerSpecs")}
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
                  {t(d.label)}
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
        {t(post.intent === "buy" ? "offer.providedByBuyer" : "offer.providedBySeller")}
      </p>

      {similar.length > 0 && (
        <section className="mt-10 sm:mt-16">
          <h2 className="font-display text-xl font-bold text-t-ink sm:text-2xl">
            {t("offer.youMayAlsoLike")}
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
        primaryLabel={actionLabel}
        contactHint={actionHint}
        disabled={quotation?.disabled}
        onContact={quotation ? quotation.onClick : contact}
        onContactIntent={loadInquiryDialog}
      />
      {quotation?.dialogs}
      {contactUsed && (
        <Suspense fallback={null}>
          <InquiryDialog
            post={post}
            title={quotation ? t("quote.action.askQuestion") : primaryLabel}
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
              {t(post.intent === "buy" ? "common.buyer" : "common.seller")} · {location}
            </DialogDescription>
          </DialogHeader>
          <dl className="space-y-3 text-sm text-t-ink">
            <div>
              <dt className="text-t-muted">{t("offer.verification")}</dt>
              <dd>
                {t(
                  post.verifiedSupplier
                    ? "offer.verifiedSupplier"
                    : post.phoneVerified
                      ? "offer.phoneVerified"
                      : "offer.notVerified",
                )}
              </dd>
            </div>
            {post.memberSince && (
              <div>
                <dt className="text-t-muted">{t("offer.memberSince")}</dt>
                <dd>{post.memberSince}</dd>
              </div>
            )}
            {post.responseTime && (
              <div>
                <dt className="text-t-muted">{t("offer.responseTime")}</dt>
                <dd>{post.responseTime}</dd>
              </div>
            )}
            {post.activeListings != null && (
              <div>
                <dt className="text-t-muted">{t("offer.activeListings")}</dt>
                <dd>{post.activeListings}</dd>
              </div>
            )}
          </dl>
        </DialogContent>
      </Dialog>
      <Dialog open={verificationRequired} onOpenChange={setVerificationRequired}>
        <DialogContent className="theme-digital max-w-md border-t-border bg-t-surface">
          <DialogHeader>
            <DialogTitle>{t("offer.verifyTitle")}</DialogTitle>
            <DialogDescription>
              {t("offer.verifyText")}
            </DialogDescription>
          </DialogHeader>
          <Link
            to="/dashboard/profile"
            className="ank-btn inline-flex min-h-11 items-center justify-center rounded-xl bg-t-primary px-4 text-sm font-semibold text-white"
          >
            {t("offer.openVerification")}
          </Link>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** The specs worth a phone's space: what the product is and how it trades. */
const MOBILE_SPECS = new Set<MessageKey>([
  "offer.grade",
  "offer.processing",
  "offer.tradeType",
  "offer.packaging",
]);

function locationText(post: MarketPost) {
  return post.region
    ? translate("market.inEthiopia", { place: regionLabel(post.region) })
    : translate("card.ethiopia");
}

function quantityText(post: MarketPost) {
  return post.quantityValue != null && post.quantityUnit
    ? `${formatNumber(post.quantityValue)} ${unitLabel(post.quantityUnit)}`
    : post.quantity || translate(post.intent === "buy" ? "offer.askBuyer" : "offer.askSeller");
}

/** Only the facts the trader actually gave; nothing is filled in for them. */
function details(post: MarketPost): { label: MessageKey; value: string }[] {
  const out: { label: MessageKey; value: string }[] = [
    { label: "offer.category", value: categoryLabel(post.categoryId) },
    { label: "offer.location", value: locationText(post) },
  ];
  if (post.grade) out.push({ label: "offer.grade", value: gradeDisplay(post.grade) });
  if (post.process) out.push({ label: "offer.processing", value: processLabel(post.process) });
  if (post.transaction)
    out.push({ label: "offer.tradeType", value: transactionLabel(post.transaction) });
  if (post.packaging) out.push({ label: "offer.packaging", value: post.packaging });
  if (post.availableFrom)
    out.push({
      label: post.intent === "buy" ? "offer.neededFrom" : "offer.availableFrom",
      value: formatAvailableDate(post.availableFrom),
    });
  out.push({ label: "offer.reference", value: post.reference });
  return out;
}

function ListingPhoto({ post, title }: { post: MarketPost; title: string }) {
  const { t } = useLanguage();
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
            aria-label={t("offer.enlargeImage")}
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
            {t(post.intent === "sell" ? "offer.forSale" : "offer.wanted")}
          </span>
          <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-t-ink shadow-sm backdrop-blur">
            {categoryLabel(post.categoryId)}
          </span>
          {post.status === "Closing Soon" && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 shadow-sm">
              {t("offer.closingSoon")}
            </span>
          )}
        </div>
      </div>
      {own && (
        <div className="mt-3 hidden gap-3 sm:flex" aria-label={t("offer.productImages")}>
          <button
            type="button"
            aria-label={t("offer.viewImage", { n: 1 })}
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
                alt={own ? title : t("offer.exampleCategoryPhoto")}
                loading="lazy"
                decoding="async"
                className="max-h-[85dvh] w-full object-contain"
              />
            )}
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label={t("offer.closeImage")}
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
              {t(own ? "offer.productPhoto" : "offer.exampleCategoryPhoto")}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ShareButton() {
  const { t } = useLanguage();
  const [feedback, setFeedback] = useState<MessageKey>("common.share");
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setFeedback("offer.linkCopied");
    } catch {
      setFeedback("offer.copyFailed");
    }
    window.setTimeout(() => setFeedback("common.share"), 1800);
  };
  return (
    <button
      type="button"
      aria-label={t(feedback === "common.share" ? "offer.copyLink" : feedback)}
      onClick={() => void share()}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-t-border px-4 text-sm font-semibold text-t-ink transition-colors hover:border-t-primary hover:text-t-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-t-primary"
    >
      <Share2 className="size-5" aria-hidden />
      <span role="status" aria-live="polite">
        {t(feedback)}
      </span>
    </button>
  );
}
