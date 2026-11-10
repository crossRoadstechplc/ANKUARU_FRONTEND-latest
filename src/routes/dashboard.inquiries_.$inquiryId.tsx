import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { InquiryDetailPage } from "@/features/dashboard/pages/inquiry-detail-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/inquiries_/$inquiryId")({
  head: () => pageHead(dashboardMeta.inquiry),
  pendingComponent: DashboardContentSkeleton,
  component: InquiryDetailPage,
});
