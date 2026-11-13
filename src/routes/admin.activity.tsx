import { createFileRoute } from "@tanstack/react-router";

import { AdminActivityPage } from "@/features/admin/pages/admin-activity-page";
import { adminMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/activity")({
  head: () => pageHead(adminMeta.activity),
  component: AdminActivityPage,
});
