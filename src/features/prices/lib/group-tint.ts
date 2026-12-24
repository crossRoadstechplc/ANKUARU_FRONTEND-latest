import type { PriceGroup } from "@/features/prices/api/prices.api";

/** Each group's badge colours, so a fuel card and a food card read apart at a glance. */
export const GROUP_TINT: Record<PriceGroup, string> = {
  fuel: "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
  food: "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300",
  drinks: "bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300",
  household: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
  personal_care: "bg-pink-100 text-pink-800 dark:bg-pink-500/15 dark:text-pink-300",
  health: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  clothing: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300",
  goods: "bg-yellow-100 text-yellow-900 dark:bg-yellow-500/15 dark:text-yellow-300",
  transport: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  utilities: "bg-lime-100 text-lime-900 dark:bg-lime-500/15 dark:text-lime-300",
  communication: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300",
  housing: "bg-stone-200 text-stone-800 dark:bg-stone-500/20 dark:text-stone-300",
  education: "bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300",
};
