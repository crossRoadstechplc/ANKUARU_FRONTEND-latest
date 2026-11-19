import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { MyEventsPage } from "@/features/dashboard/pages/my-content-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/my-events")({
  head: () => pageHead(dashboardMeta.myEvents),
  pendingComponent: DashboardContentSkeleton,
  component: MyEventsPage,
});
