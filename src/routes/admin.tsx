import { createFileRoute } from "@tanstack/react-router";

import { AdminLayout } from "@/features/admin/pages/admin-layout";
import { adminMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin")({
  head: () => pageHead(adminMeta.overview),
  component: AdminLayout,
});
