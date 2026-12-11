import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { AnnouncementsPage } from "@/features/dashboard/pages/announcements-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/announcements")({
  head: () => pageHead(dashboardMeta.announcements),
  pendingComponent: DashboardContentSkeleton,
  component: AnnouncementsPage,
});
