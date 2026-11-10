import { createFileRoute } from "@tanstack/react-router";

import { AdminContentPage } from "@/features/admin/pages/admin-content-page";
import { adminMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/content/")({
  head: () => pageHead(adminMeta.content),
  component: AdminContentPage,
});
