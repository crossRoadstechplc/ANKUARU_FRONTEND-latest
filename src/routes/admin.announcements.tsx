import { createFileRoute } from "@tanstack/react-router";

import { AnnouncementsPage } from "@/features/admin/pages/announcements-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/announcements")({
  head: () => pageHead(adminPageMeta("Announcements")),
  component: AnnouncementsPage,
});
