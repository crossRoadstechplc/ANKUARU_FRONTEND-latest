import { createFileRoute, notFound } from "@tanstack/react-router";

import { fetchPublicPost } from "@/features/admin/api/content.api";
import { ApiRequestError } from "@/shared/api/client";
import { NewsDetailPage } from "@/features/marketplace/pages/news-detail-page";
import { queryKeys } from "@/shared/api/query-keys";
import { marketplaceMeta, pageHead } from "@/shared/meta";

/** A full news story: open to everyone, signed in or not. */
export const Route = createFileRoute("/news_/$newsId")({
  ssr: false,
  loader: async ({ context, params }) => {
    let item;
    try {
      item = await context.queryClient.ensureQueryData({
        queryKey: [...queryKeys.content.news, params.newsId],
        queryFn: () => fetchPublicPost("news", params.newsId),
      });
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 404) throw notFound();
      throw error;
    }
    return { item, all: [item] };
  },
  head: ({ loaderData }) =>
    pageHead(
      loaderData
        ? {
            ...marketplaceMeta.news,
            title: loaderData.item.title,
            description: loaderData.item.summary,
          }
        : marketplaceMeta.news,
    ),
  component: NewsDetailPage,
});
