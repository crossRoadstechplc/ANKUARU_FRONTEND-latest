import type { CategoryId, PostIntent } from "@/features/marketplace/types/commodity";

/** Autoplay interval for the homepage hero carousel (ms). */
export const HERO_AUTOPLAY_DELAY_MS = 4500;

export type HeroCta = {
  label: string;
  /** TanStack Router path */
  to: "/explore/offers" | "/post";
  /** Optional shareable search params for /explore/offers */
  search?: {
    intent?: PostIntent | "all";
    category?: CategoryId | "all";
  };
};

export type HeroSlide = {
  id: string;
  badge: string;
  headline: string;
  /** The words of the headline shown in the accent colour. */
  highlight?: string;
  subheadline: string;
  primaryCta: HeroCta;
  secondaryCta?: HeroCta;
  trustCue: string;
  image: string;
  imageMobile: string;
  imageAlt: string;
};

/** The homepage hero: a short introduction to ANKUARU, one idea per slide. */
export const heroSlides: HeroSlide[] = [
  {
    id: "welcome",
    badge: "Welcome to ANKUARU",
    headline: "Ethiopia's commodity marketplace.",
    highlight: "commodity marketplace",
    subheadline:
      "ANKUARU brings buyers and sellers of Ethiopian agricultural commodities together in one trusted place.",
    primaryCta: { label: "Explore the market", to: "/explore/offers" },
    secondaryCta: { label: "Post a listing", to: "/post" },
    trustCue: "Commodity marketplace",
    image: "/hero/marketplace.jpg",
    imageMobile: "/hero/marketplace-mobile.jpg",
    imageAlt: "Commodity marketplace trading floor atmosphere",
  },
  {
    id: "sellers",
    badge: "For sellers",
    headline: "Reach buyers across the country.",
    highlight: "buyers",
    subheadline: "Post a sell offer in minutes and let serious buyers find your product.",
    primaryCta: { label: "Post a sell offer", to: "/post" },
    secondaryCta: {
      label: "See buy requests",
      to: "/explore/offers",
      search: { intent: "buy" },
    },
    trustCue: "Buy requests and sell offers",
    image: "/hero/seller.jpg",
    imageMobile: "/hero/seller-mobile.jpg",
    imageAlt: "Commodity seller preparing goods for export",
  },
  {
    id: "buyers",
    badge: "For buyers",
    headline: "Find the supply you need.",
    highlight: "supply",
    subheadline:
      "Compare offers by product, grade, region and quantity, then talk to the seller directly.",
    primaryCta: {
      label: "Find supply",
      to: "/explore/offers",
      search: { intent: "sell" },
    },
    secondaryCta: { label: "Post a buy request", to: "/post" },
    trustCue: "Buy requests and sell offers",
    image: "/hero/buyer.jpg",
    imageMobile: "/hero/buyer-mobile.jpg",
    imageAlt: "Buyer reviewing commodity supply options",
  },
  {
    id: "coffee",
    badge: "Trade with confidence",
    headline: "Verified traders. Clear listings.",
    highlight: "Verified traders.",
    subheadline:
      "From coffee to pulses and oilseeds, every listing shows what you need to know before you trade.",
    primaryCta: { label: "Browse listings", to: "/explore/offers" },
    trustCue: "Buy requests and sell offers",
    image: "/hero/coffee.jpg",
    imageMobile: "/hero/coffee-mobile.jpg",
    imageAlt: "Ethiopian coffee beans ready for export",
  },
];
