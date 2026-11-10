import { createFileRoute } from "@tanstack/react-router";

import { OverallAnalyticsPage } from "@/features/admin/pages/analytics/overall-analytics-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/analytics/")({
  head: () => pageHead(adminPageMeta("Analytics")),
  component: OverallAnalyticsPage,
});
