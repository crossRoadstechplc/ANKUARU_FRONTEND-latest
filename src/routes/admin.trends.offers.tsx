import { createFileRoute } from "@tanstack/react-router";

import { TrendOffersPage } from "@/features/admin/pages/trends/trend-offers-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/trends/offers")({
  head: () => pageHead(adminPageMeta("List of offers")),
  component: TrendOffersPage,
});
