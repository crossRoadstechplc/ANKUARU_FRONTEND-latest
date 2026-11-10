import { createFileRoute } from "@tanstack/react-router";

import { LoginPage } from "@/features/auth/pages/login-page";
import { validateLoginSearch } from "@/features/auth/schemas/auth.schema";
import { authMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/login")({
  validateSearch: validateLoginSearch,
  head: () => pageHead(authMeta.login),
  component: LoginPage,
});
