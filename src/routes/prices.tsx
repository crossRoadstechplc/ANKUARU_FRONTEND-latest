import { createFileRoute } from "@tanstack/react-router";

import { PricesPage } from "@/features/prices/pages/prices-page";
import { marketplaceMeta, pageHead } from "@/shared/meta";

/** Fuel, food and other everyday prices: open to everyone, signed in or not. */
export const Route = createFileRoute("/prices")({
  head: () => pageHead(marketplaceMeta.prices),
  component: PricesPage,
});
