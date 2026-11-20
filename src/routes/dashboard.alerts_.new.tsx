import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { ListingAlertFormPage } from "@/features/dashboard/pages/listing-alerts-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/alerts_/new")({
  head: () => pageHead(dashboardMeta.newAlert),
  pendingComponent: DashboardContentSkeleton,
  component: () => <ListingAlertFormPage />,
});
