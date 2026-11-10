import { createFileRoute } from "@tanstack/react-router";

import { DashboardLayout } from "@/features/dashboard/pages/dashboard-layout";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard")({
  head: () => pageHead(dashboardMeta.overview),
  component: DashboardLayout,
});
