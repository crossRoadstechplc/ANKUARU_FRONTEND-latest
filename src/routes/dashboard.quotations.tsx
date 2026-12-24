import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { MyQuotationsPage } from "@/features/negotiation/pages/my-quotations-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/quotations")({
  head: () => pageHead(dashboardMeta.quotations),
  pendingComponent: DashboardContentSkeleton,
  component: MyQuotationsPage,
});
