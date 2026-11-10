import { createFileRoute } from "@tanstack/react-router";

import { PropertyValuesPage } from "@/features/admin/pages/products/property-values-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/products/values")({
  head: () => pageHead(adminPageMeta("Property values")),
  component: PropertyValuesPage,
});
