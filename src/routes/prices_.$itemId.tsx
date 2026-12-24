import { createFileRoute } from "@tanstack/react-router";

import { fetchItemPrices } from "@/features/prices/api/prices.api";
import { ItemPricePage } from "@/features/prices/pages/item-price-page";
import { queryKeys } from "@/shared/api/query-keys";
import { marketplaceMeta, pageHead } from "@/shared/meta";

/** One item's price in every city and over time; titled after the item. */
export const Route = createFileRoute("/prices_/$itemId")({
  // Like the other public detail pages, the data loads in the browser.
  ssr: false,
  loader: async ({ context, params }) => {
    try {
      const data = await context.queryClient.ensureQueryData({
        queryKey: queryKeys.itemPrices(params.itemId, 24),
        queryFn: () => fetchItemPrices(params.itemId, 24),
      });
      return { name: data.item.name };
    } catch {
      // The page shows "not on the board" or a retry button itself.
      return { name: null };
    }
  },
  head: ({ loaderData }) =>
    pageHead(
      loaderData?.name
        ? {
            title: `${loaderData.name} price in Ethiopia`,
            description: `${loaderData.name} prices across Ethiopian cities, with history and sources.`,
          }
        : marketplaceMeta.prices,
    ),
  component: ItemPriceRoute,
});

function ItemPriceRoute() {
  const { itemId } = Route.useParams();
  return <ItemPricePage itemId={itemId} />;
}
