import { createFileRoute } from "@tanstack/react-router";

import { PostTrendPage } from "@/features/admin/pages/trends/activity-trend-pages";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/trends/posts")({
  head: () => pageHead(adminPageMeta("Post trend")),
  component: PostTrendPage,
});
