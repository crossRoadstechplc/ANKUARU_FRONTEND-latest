import { createFileRoute } from "@tanstack/react-router";

import { AdminContentPage } from "@/features/admin/pages/admin-content-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/content/events")({
  head: () => pageHead(adminPageMeta("Events")),
  component: () => <AdminContentPage kind="Event" />,
});
