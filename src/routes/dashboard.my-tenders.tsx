import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { MyTendersPage } from "@/features/dashboard/pages/my-content-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/my-tenders")({
  head: () => pageHead(dashboardMeta.myTenders),
  pendingComponent: DashboardContentSkeleton,
  component: MyTendersPage,
});
