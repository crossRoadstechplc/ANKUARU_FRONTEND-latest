import type { OfferSearch } from "@/features/marketplace/types/commodity";

type MarketplaceChannel = {
  id: "offers" | "requests" | "auctions" | "workspace";
  label: string;
  action: string;
} & (
  | { availability: "available"; to: "/explore/offers"; search: OfferSearch }
  | { availability: "available"; to: "/dashboard" }
  | { availability: "planned"; to: "/"; hash: "auctions" }
);

/** Navigation and availability are shared by homepage entry points. */
export const marketplaceChannels: MarketplaceChannel[] = [
  {
    id: "offers",
    label: "Sell offers",
    action: "Find your next supplier",
    availability: "available",
    to: "/explore/offers",
    search: { intent: "sell" },
  },
  {
    id: "requests",
    label: "Buy requests",
    action: "Explore sourcing opportunities",
    availability: "available",
    to: "/explore/offers",
    search: { intent: "buy" },
  },
  {
    id: "auctions",
    label: "Auctions",
    action: "Preview what’s next",
    availability: "planned",
    to: "/",
    hash: "auctions",
  },
  {
    id: "workspace",
    label: "Business workspace",
    action: "Manage your trade activity",
    availability: "available",
    to: "/dashboard",
  },
];

/** Planned capabilities only; bidding is not enabled. */
export const plannedAuctionFeatures = [
  { id: "timed", label: "Timed auctions", detail: "Scheduled bidding windows" },
  { id: "reserve", label: "Reserve prices", detail: "Seller-defined minimums" },
  { id: "history", label: "Bid history", detail: "A clear record of every bid" },
] as const;
