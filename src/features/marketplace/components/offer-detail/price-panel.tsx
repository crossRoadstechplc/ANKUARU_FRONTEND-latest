import {
  CalendarDays,
  FileText,
  Globe2,
  Info,
  MessageCircle,
  Package,
  ShieldCheck,
} from "lucide-react";

import { maskPrice, useShowPrices } from "@/features/marketplace/hooks/use-show-prices";
import { useLanguage } from "@/shared/i18n/use-language";
import {
  displayOrNA,
  formatAvailableDate,
  formatPostedAt,
  formatPrice,
  formatQuantity,
} from "@/features/marketplace/lib/commodity-labels";
import type { MarketPost } from "@/features/marketplace/types/commodity";

import { Fact } from "./detail-parts";

/** Price, quantity and trade terms, with the contact actions. */
export function PricePanel({
  post,
  primaryLabel,
  contactHint,
  onContact,
  onContactIntent,
}: {
  post: MarketPost;
  primaryLabel: string;
  /** What the visitor must do before contacting, shown above the buttons. */
  contactHint?: string | undefined;
  onContact: () => void;
  /** Called when a contact action is likely, to start loading the form early. */
  onContactIntent: () => void;
}) {
  const { showPrices, locked } = useShowPrices();
  const { t } = useLanguage();
  return (
    <aside className="rounded-2xl border border-t-border bg-t-surface p-5 shadow-sm sm:p-6">
      <h2 className="font-display text-base font-bold text-t-ink">Price & quantity</h2>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-2 border-b border-t-border pb-5">
        <div>
          <p className="text-xl font-extrabold tracking-tight text-t-ink sm:text-2xl">
            {/* Visitors get no prices from the API: a sign-in prompt stands in. */}
            {locked
              ? t("card.priceLocked")
              : maskPrice(
                  formatPrice(post.priceAmount, post.priceUnit, post.priceCurrency),
                  showPrices,
                )}
          </p>
          <p className="mt-1 text-xs text-t-muted">
            {post.intent === "buy" ? "Target price" : "Indicative price"}
          </p>
        </div>
        <span className="rounded-full border border-t-primary px-3 py-1 text-xs font-bold text-t-primary">
          {post.intent === "buy" ? "Buying" : "Selling"}
        </span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4">
        <Fact
          icon={<Package className="h-4 w-4" />}
          label={post.intent === "buy" ? "Required quantity" : "Available quantity"}
          value={
            post.quantityValue != null && post.quantityUnit
              ? `${post.quantityValue} ${post.quantityUnit}`
              : formatQuantity(post)
          }
        />
        <Fact
          icon={<Package className="h-4 w-4" />}
          label="Minimum order"
          value={
            post.quantityValue
              ? `${Math.max(1, Math.round(post.quantityValue / 4))} MT`
              : "On request"
          }
        />
        <Fact
          icon={<Package className="h-4 w-4" />}
          label="Unit"
          value={post.quantityUnit === "MT" ? "Metric ton" : displayOrNA(post.quantityUnit)}
        />
        <Fact icon={<FileText className="h-4 w-4" />} label="Payment terms" value="T/T, LC" />
        <Fact icon={<Globe2 className="h-4 w-4" />} label="Delivery terms" value="FOB Djibouti" />
        <Fact
          icon={<CalendarDays className="h-4 w-4" />}
          label={post.intent === "buy" ? "Needed from" : "Available from"}
          value={post.availableFrom ? formatAvailableDate(post.availableFrom) : "Now"}
        />
      </dl>
      {contactHint && (
        <p className="mt-5 flex items-start gap-2 rounded-lg bg-t-primary/5 px-3 py-2 text-xs text-t-ink">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-t-primary" aria-hidden />
          {contactHint}
        </p>
      )}
      <button
        type="button"
        onClick={onContact}
        onPointerEnter={() => void onContactIntent()}
        onFocus={() => void onContactIntent()}
        className="ank-btn mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-t-cta px-5 text-sm font-bold text-white"
      >
        <MessageCircle className="h-4 w-4" />{" "}
        {post.intent === "buy" ? primaryLabel : "Request quote"}
      </button>
      <button
        type="button"
        onClick={onContact}
        onPointerEnter={() => void onContactIntent()}
        onFocus={() => void onContactIntent()}
        className="ank-btn mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-t-border bg-t-soft/50 text-sm font-semibold text-t-ink"
      >
        <MessageCircle className="h-4 w-4" />{" "}
        {post.intent === "buy" ? "Contact buyer" : "Contact supplier"}
      </button>
      <p className="mt-4 flex items-center gap-2 text-xs text-t-muted">
        <ShieldCheck className="h-4 w-4 text-t-success" />{" "}
        {post.verifiedSupplier
          ? "Verified profile · Safe and secure trading"
          : "Use secure messaging for all trade discussions"}
      </p>
    </aside>
  );
}
