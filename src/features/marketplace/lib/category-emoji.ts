import type { CategoryId } from "@/features/marketplace/types/commodity";

/** Stand-in photos for listings posted without one, labelled so nobody mistakes them for the lot. */
export const CATEGORY_PHOTO: Partial<Record<CategoryId, string>> = {
  coffee: "/marketplace/sample-coffee.png",
  "oil-seeds": "/marketplace/sample-sesame.png",
  "spices-herbs": "/marketplace/sample-spices.png",
  "pulses-legumes": "/marketplace/sample-chickpeas.png",
  "grains-cereals": "/marketplace/sample-teff.png",
};
