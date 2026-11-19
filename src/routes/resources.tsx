import { createFileRoute } from "@tanstack/react-router";

import { ResourcesPage } from "@/features/marketplace/pages/resources-page";
import { pageHead } from "@/shared/meta";

export const Route = createFileRoute("/resources")({
  head: () =>
    pageHead({
      title: "Resources",
      description: "Guides, reports, regulations and videos for the Ethiopian commodity market.",
    }),
  component: ResourcesPage,
});
