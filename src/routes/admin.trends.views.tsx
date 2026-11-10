import { createFileRoute } from "@tanstack/react-router";

import { ViewTrendPage } from "@/features/admin/pages/trends/activity-trend-pages";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/trends/views")({
  head: () => pageHead(adminPageMeta("View trend")),
  component: ViewTrendPage,
});
