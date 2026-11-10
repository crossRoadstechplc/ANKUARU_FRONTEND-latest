import { createFileRoute, Outlet, stripSearchParams } from "@tanstack/react-router";

import {
  DEFAULT_OFFER_SEARCH,
  parseOfferSearch,
} from "@/features/marketplace/schemas/search-params.schema";

/** Marketplace filters live in the URL so every view can be shared. */
export const Route = createFileRoute("/explore/offers")({
  validateSearch: parseOfferSearch,
  search: {
    middlewares: [stripSearchParams(DEFAULT_OFFER_SEARCH)],
  },
  component: Outlet,
});
