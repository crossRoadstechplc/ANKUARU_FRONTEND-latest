import { createFileRoute } from "@tanstack/react-router";

import { AdminAlertsPage } from "@/features/admin/pages/admin-alerts-page";
import { adminMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/alerts")({
  head: () => pageHead(adminMeta.alerts),
  component: AdminAlertsPage,
});
