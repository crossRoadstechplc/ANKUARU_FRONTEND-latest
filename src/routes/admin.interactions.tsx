import { createFileRoute } from "@tanstack/react-router";

import { AdminInteractionsPage } from "@/features/admin/pages/admin-interactions-page";
import { adminMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/interactions")({
  head: () => pageHead(adminMeta.interactions),
  component: AdminInteractionsPage,
});
