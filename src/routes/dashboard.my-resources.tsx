import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { MyResourcesPage } from "@/features/dashboard/pages/my-resources-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/my-resources")({
  head: () => pageHead(dashboardMeta.myResources),
  pendingComponent: DashboardContentSkeleton,
  component: MyResourcesPage,
});
