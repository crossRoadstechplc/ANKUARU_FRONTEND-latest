import { createFileRoute } from "@tanstack/react-router";

import { ProductsPage } from "@/features/admin/pages/products/products-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/products/")({
  head: () => pageHead(adminPageMeta("Products")),
  component: ProductsPage,
});
