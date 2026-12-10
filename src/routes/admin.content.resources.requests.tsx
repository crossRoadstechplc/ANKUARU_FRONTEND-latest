import { createFileRoute } from "@tanstack/react-router";

import { ResourceRequestsPage } from "@/features/admin/pages/content/resource-requests-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/content/resources/requests")({
  head: () => pageHead(adminPageMeta("Resource access requests")),
  component: ResourceRequestsPage,
});
