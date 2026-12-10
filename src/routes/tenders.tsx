import { createFileRoute } from "@tanstack/react-router";

import { TendersPage } from "@/features/marketplace/pages/tenders-page";
import { pageHead } from "@/shared/meta";

export const Route = createFileRoute("/tenders")({
  head: () =>
    pageHead({
      title: "Tenders",
      description: "Open procurement opportunities across the Ethiopian commodity market.",
    }),
  component: TendersPage,
});
