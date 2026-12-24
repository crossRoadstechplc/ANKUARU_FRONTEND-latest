import type { PageMeta } from "../page-head";

export const marketplaceMeta = {
  home: {
    title: "ANKUARU B2B Marketplace",
    fullTitle: true,
    description:
      "Source and sell Ethiopian commodities. Browse lots and RFQs by grade, origin, and volume. Coffee first.",
    share: {
      description:
        "A trade desk for exporters, importers, and buyers. Open lots, RFQs, and structured inquiries.",
    },
  },
  browse: {
    title: "Browse Market",
    description: "Browse buy requests and sell offers with simple, shareable filters.",
  },
  offer: { title: "Offer" },
  about: {
    title: "About us",
    description:
      "ANKUARU is the B2B trade platform for Ethiopian agricultural commodities, connecting producers, exporters and buyers through verified listings, market intelligence and direct engagement.",
  },
  contact: {
    title: "Contact us",
    description:
      "Contact the ANKUARU team about account support, business verification, partnerships or advertising. We typically respond within one working day.",
  },
  prices: {
    title: "Fuel and food prices in Ethiopia",
    description:
      "Today's fuel, food and everyday prices in Addis Ababa and other Ethiopian cities, in birr, US dollars, euros or dirhams, with sources.",
  },
  news: {
    title: "News",
    description:
      "ANKUARU market news feeds: coffee trade updates, origins, export notes, and platform announcements.",
  },
} satisfies Record<string, PageMeta>;

/** An offer's page is titled after its product. */
export function offerMeta(productLabel: string): PageMeta {
  return { ...marketplaceMeta.offer, title: productLabel };
}
