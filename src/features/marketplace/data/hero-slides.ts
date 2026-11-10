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
  subheadline: string;
  primaryCta: HeroCta;
  secondaryCta?: HeroCta;
  trustCue: string;
  image: string;
  imageMobile: string;
  imageAlt: string;
};

export const heroSlides: HeroSlide[] = [
  {
    id: "marketplace",
    badge: "Ethiopian commodities",
    headline: "Find your next trade.",
    subheadline: "Browse clear buy requests and sell offers.",
    primaryCta: { label: "Browse", to: "/explore/offers" },
    secondaryCta: { label: "Post a listing", to: "/post" },
    trustCue: "Commodity marketplace",
    image: "/hero/marketplace.jpg",
    imageMobile: "/hero/marketplace-mobile.jpg",
    imageAlt: "Commodity marketplace trading floor atmosphere",
  },
  {
    id: "sellers",
    badge: "For sellers",
    headline: "Reach more buyers.",
    subheadline: "Create a clear sell offer in minutes.",
    primaryCta: {
      label: "Post a sell offer",
      to: "/post",
    },
    secondaryCta: {
      label: "View demand",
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
    headline: "Source with confidence.",
    subheadline: "Compare product, grade, region, and quantity.",
    primaryCta: {
      label: "Find supply",
      to: "/explore/offers",
      search: { intent: "sell" },
    },
    secondaryCta: {
      label: "Post a buy request",
      to: "/post",
    },
    trustCue: "Buy requests and sell offers",
    image: "/hero/buyer.jpg",
    imageMobile: "/hero/buyer-mobile.jpg",
    imageAlt: "Buyer reviewing commodity supply options",
  },
  {
    id: "coffee",
    badge: "Featured · Coffee",
    headline: "Discover Ethiopian coffee.",
    subheadline: "Browse coffee by grade, origin, and process.",
    primaryCta: {
      label: "Explore coffee",
      to: "/explore/offers",
      search: { category: "coffee" },
    },
    secondaryCta: { label: "Browse all", to: "/explore/offers" },
    trustCue: "Buy requests and sell offers",
    image: "/hero/coffee.jpg",
    imageMobile: "/hero/coffee-mobile.jpg",
    imageAlt: "Ethiopian coffee beans ready for export",
  },
];
