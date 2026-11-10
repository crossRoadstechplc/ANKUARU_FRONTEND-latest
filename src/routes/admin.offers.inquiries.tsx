import { createFileRoute } from "@tanstack/react-router";

import { OffersListPage } from "@/features/admin/pages/offers/offers-list-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/offers/inquiries")({
  head: () => pageHead(adminPageMeta("RFQ")),
  component: () => <OffersListPage intent="buy" />,
});
