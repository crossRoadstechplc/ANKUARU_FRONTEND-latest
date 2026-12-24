import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import {
  ConsumerPricesPage,
  type ConsumerPricesTab,
} from "@/features/admin/pages/consumer-prices/consumer-prices-page";
import { adminMeta, pageHead } from "@/shared/meta";

const searchSchema = z.object({
  tab: z.enum(["enter", "history", "items", "places"]).optional().catch(undefined),
});

export const Route = createFileRoute("/admin/consumer-prices")({
  validateSearch: searchSchema,
  head: () => pageHead(adminMeta.consumerPrices),
  component: ConsumerPricesRoute,
});

function ConsumerPricesRoute() {
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <ConsumerPricesPage
      tab={tab ?? "enter"}
      onTab={(next: ConsumerPricesTab) =>
        void navigate({ search: next === "enter" ? {} : { tab: next }, replace: true })
      }
    />
  );
}
