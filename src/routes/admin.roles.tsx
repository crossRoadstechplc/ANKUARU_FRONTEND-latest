import { createFileRoute } from "@tanstack/react-router";

import { AdminRolesPage } from "@/features/admin/pages/admin-roles-page";
import { adminMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/roles")({
  head: () => pageHead(adminMeta.roles),
  component: AdminRolesPage,
});
