import { createFileRoute } from "@tanstack/react-router";

import { AdminModerationPage } from "@/features/admin/pages/admin-moderation-page";
import { adminMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/moderation")({
  head: () => pageHead(adminMeta.moderation),
  component: AdminModerationPage,
});
