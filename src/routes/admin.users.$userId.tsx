import { createFileRoute } from "@tanstack/react-router";

import { AdminUserPage } from "@/features/admin/pages/admin-user-page";
import { adminMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/users/$userId")({
  head: () => pageHead(adminMeta.user),
  component: AdminUserPage,
});
