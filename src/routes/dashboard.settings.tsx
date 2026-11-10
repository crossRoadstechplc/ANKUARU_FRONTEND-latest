import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { SettingsPage } from "@/features/dashboard/pages/settings-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/settings")({
  head: () => pageHead(dashboardMeta.settings),
  pendingComponent: DashboardContentSkeleton,
  component: SettingsPage,
});
