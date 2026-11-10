import { createFileRoute } from "@tanstack/react-router";

import { AdminListingsPage } from "@/features/admin/pages/admin-listings-page";
import { adminMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/listings")({
  head: () => pageHead(adminMeta.listings),
  component: AdminListingsPage,
});
