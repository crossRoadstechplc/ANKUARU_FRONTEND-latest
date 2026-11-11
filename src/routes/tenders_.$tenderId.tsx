import { createFileRoute, notFound } from "@tanstack/react-router";

import { fetchPublicPost } from "@/features/admin/api/content.api";
import { TenderDetailPage } from "@/features/marketplace/pages/tender-detail-page";
import { ApiRequestError } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import { pageHead } from "@/shared/meta";

export const Route = createFileRoute("/tenders_/$tenderId")({
  loader: async ({ context, params }) => {
    let item;
    try {
      item = await context.queryClient.ensureQueryData({
        queryKey: [...queryKeys.content.tenders, params.tenderId],
        queryFn: () => fetchPublicPost("tenders", params.tenderId),
      });
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 404) throw notFound();
      throw error;
    }
    return { item };
  },
  head: ({ loaderData }) =>
    pageHead(
      loaderData
        ? { title: loaderData.item.title, description: loaderData.item.summary }
        : { title: "Tender", description: "Published tender details." },
    ),
  component: TenderDetailPage,
});
