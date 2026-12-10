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
      "Who we are: ANKUARU connects buyers and sellers of Ethiopian agricultural commodities. Find out how it works and how to contact us.",
  },
  contact: {
    title: "Contact us",
    description:
      "Send the ANKUARU team a message about buying, selling, verification or partnerships.",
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
