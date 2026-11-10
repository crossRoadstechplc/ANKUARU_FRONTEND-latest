import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { ActivityPage } from "@/features/dashboard/pages/activity-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/activity")({
  head: () => pageHead(dashboardMeta.activity),
  pendingComponent: DashboardContentSkeleton,
  component: ActivityPage,
});
