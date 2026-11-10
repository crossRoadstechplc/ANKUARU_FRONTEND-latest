import { createFileRoute } from "@tanstack/react-router";

import { ResourcesPage } from "@/features/admin/pages/content/resource-pages";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/content/resources/")({
  head: () => pageHead(adminPageMeta("Resources")),
  component: ResourcesPage,
});
