import { createFileRoute } from "@tanstack/react-router";

import { AdminLoginPage } from "@/features/admin/pages/admin-login-page";
import { validateLoginSearch } from "@/features/auth/schemas/auth.schema";
import { authMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/login")({
  validateSearch: validateLoginSearch,
  head: () => pageHead(authMeta.adminLogin),
  component: AdminLoginPage,
});
