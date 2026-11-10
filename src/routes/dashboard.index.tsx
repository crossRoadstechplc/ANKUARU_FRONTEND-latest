import { createFileRoute } from "@tanstack/react-router";

import { DashboardOverviewPage } from "@/features/dashboard/pages/overview-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/")({
  head: () => pageHead(dashboardMeta.overview),
  component: DashboardOverviewPage,
});
