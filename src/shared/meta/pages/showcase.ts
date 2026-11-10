import type { PageMeta } from "../page-head";

/** Design explorations that sit beside the product. */
export const showcaseMeta = {
  themes: {
    title: "Marketplace Theme Explorations — Bazaar, Trade, Digital, Merkato",
    fullTitle: true,
    description: "Four named-metaphor color systems for marketplace platforms, with live previews.",
    share: {
      title: "Marketplace Theme Explorations",
      description: "Bazaar, Trade, Digital and Merkato color systems previewed side by side.",
    },
  },
  trade: {
    title: "Tradehouse — Where Ethiopian commerce is signed",
    fullTitle: true,
    description:
      "A sample commerce-platform landing page in the Trade theme: ledger aesthetics, wax-seal brand color, verified sellers and prices in ETB.",
    share: { description: "Sample marketplace landing page using the Trade theme." },
  },
} satisfies Record<string, PageMeta>;
