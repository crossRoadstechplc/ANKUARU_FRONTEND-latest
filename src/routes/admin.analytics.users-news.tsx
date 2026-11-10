import { createFileRoute } from "@tanstack/react-router";

import { UsersNewsAnalyticsPage } from "@/features/admin/pages/analytics/users-news-analytics-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/analytics/users-news")({
  head: () => pageHead(adminPageMeta("User and news analytics")),
  component: UsersNewsAnalyticsPage,
});
