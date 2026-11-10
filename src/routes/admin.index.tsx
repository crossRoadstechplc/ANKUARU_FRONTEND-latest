import { createFileRoute } from "@tanstack/react-router";

import { AdminOverviewPage } from "@/features/admin/pages/admin-overview-page";
import { adminMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/")({
  head: () => pageHead(adminMeta.overview),
  component: AdminOverviewPage,
});
