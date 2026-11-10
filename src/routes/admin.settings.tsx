import { createFileRoute } from "@tanstack/react-router";

import { AdminSettingsPage } from "@/features/admin/pages/admin-settings-page";
import { adminMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/settings")({
  head: () => pageHead(adminMeta.settings),
  component: AdminSettingsPage,
});
