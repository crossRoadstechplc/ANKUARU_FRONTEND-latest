import { createFileRoute } from "@tanstack/react-router";

import { AdminVerificationPage } from "@/features/admin/pages/admin-verification-page";
import { adminMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/verification")({
  head: () => pageHead(adminMeta.verification),
  component: AdminVerificationPage,
});
