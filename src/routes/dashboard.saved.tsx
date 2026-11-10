import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { SavedPage } from "@/features/dashboard/pages/saved-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/saved")({
  head: () => pageHead(dashboardMeta.saved),
  pendingComponent: DashboardContentSkeleton,
  component: SavedPage,
});
