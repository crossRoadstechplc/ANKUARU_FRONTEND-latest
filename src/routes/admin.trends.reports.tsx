import { createFileRoute } from "@tanstack/react-router";

import { PowerBiPage } from "@/features/admin/pages/trends/activity-trend-pages";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/trends/reports")({
  head: () => pageHead(adminPageMeta("Power BI reports")),
  component: PowerBiPage,
});
