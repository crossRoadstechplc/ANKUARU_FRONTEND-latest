import { createFileRoute } from "@tanstack/react-router";

import { PostStatisticsPage } from "@/features/admin/pages/content/post-statistics-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/content/statistics")({
  head: () => pageHead(adminPageMeta("Post statistics")),
  component: PostStatisticsPage,
});
