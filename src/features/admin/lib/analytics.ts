import type { Period } from "@/features/admin/api/insights.api";
import type { CategoryId } from "@/features/marketplace/types/commodity";

export const ANALYTICS_PERIODS: { days: Period; label: string }[] = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 365, label: "1 year" },
];

/** Analytics pages per commodity: URL slug, menu label and category. */
export const COMMODITY_SECTIONS: { slug: string; label: string; categoryId: CategoryId }[] = [
  { slug: "coffee", label: "Main Commodity", categoryId: "coffee" },
  { slug: "spice", label: "Spice", categoryId: "spices-herbs" },
  { slug: "fruit", label: "Fruit", categoryId: "fruit-crops" },
  { slug: "pulse", label: "Pulse", categoryId: "pulses-legumes" },
  { slug: "oil-seed", label: "Oil Seed", categoryId: "oil-seeds" },
  { slug: "vegetable", label: "Vegetable", categoryId: "vegetables" },
  { slug: "root-crop", label: "Root Crop", categoryId: "root-crops" },
  { slug: "building-materials", label: "Building Materials", categoryId: "building-materials" },
  { slug: "grains-cereals", label: "Grains And Cereals", categoryId: "grains-cereals" },
];

