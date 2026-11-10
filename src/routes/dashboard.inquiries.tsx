import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { InquiriesPage } from "@/features/dashboard/pages/inquiries-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/inquiries")({
  head: () => pageHead(dashboardMeta.inquiries),
  pendingComponent: DashboardContentSkeleton,
  component: InquiriesPage,
});
