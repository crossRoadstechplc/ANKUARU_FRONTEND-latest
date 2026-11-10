import type { PageMeta } from "./page-head";

export const SITE_NAME = "ANKUARU";

/** Defaults for every page; routes override the title and description. */
export const siteMeta = {
  title: "ANKUARU — Ethiopian commodity marketplace",
  fullTitle: true,
  description:
    "Explore Ethiopian coffee and commodities. Browse buy requests and sell offers in the ANKUARU marketplace.",
  share: { description: "Discover coffee, commodity listings, and trading opportunities." },
} satisfies PageMeta;
