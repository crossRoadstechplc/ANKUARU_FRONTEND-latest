import { createFileRoute } from "@tanstack/react-router";

import { ProductPricesPage } from "@/features/admin/pages/products/product-prices-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/products/prices")({
  head: () => pageHead(adminPageMeta("Product prices")),
  component: ProductPricesPage,
});
