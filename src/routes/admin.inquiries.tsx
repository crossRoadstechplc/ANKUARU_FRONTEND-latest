import { createFileRoute } from "@tanstack/react-router";

import { AdminInquiriesPage } from "@/features/admin/pages/admin-inquiries-page";
import { adminMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/inquiries")({
  head: () => pageHead(adminMeta.inquiries),
  component: AdminInquiriesPage,
});
