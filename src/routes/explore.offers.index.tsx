import { createFileRoute } from "@tanstack/react-router";

import { BrowseOffersPage } from "@/features/marketplace/pages/browse-offers-page";
import { marketplaceMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/explore/offers/")({
  head: () => pageHead(marketplaceMeta.browse),
  component: BrowseOffersPage,
});
