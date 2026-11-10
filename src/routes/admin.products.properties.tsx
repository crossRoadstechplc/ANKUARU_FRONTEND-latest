import { createFileRoute } from "@tanstack/react-router";

import { PropertiesPage } from "@/features/admin/pages/products/properties-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/products/properties")({
  head: () => pageHead(adminPageMeta("Properties")),
  component: PropertiesPage,
});
