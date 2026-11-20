import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { ListingAlertsPage } from "@/features/dashboard/pages/listing-alerts-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/alerts")({
  head: () => pageHead(dashboardMeta.alerts),
  pendingComponent: DashboardContentSkeleton,
  component: ListingAlertsPage,
});
