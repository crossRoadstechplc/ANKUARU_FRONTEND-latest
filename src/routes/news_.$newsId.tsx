import { createFileRoute, notFound } from "@tanstack/react-router";

import { fetchPublicNews } from "@/features/admin/api/content.api";
import { newsItems } from "@/features/marketplace/data/news";
import { NewsDetailPage } from "@/features/marketplace/pages/news-detail-page";
import { queryKeys } from "@/shared/api/query-keys";
import { marketplaceMeta, pageHead } from "@/shared/meta";

/** One story, open to everyone (no sign-in needed). */
export const Route = createFileRoute("/news_/$newsId")({
  loader: async ({ context, params }) => {
    const live = await context.queryClient
      .ensureQueryData({ queryKey: queryKeys.content.news, queryFn: fetchPublicNews })
      .catch(() => []);
    // Bundled stories (shown in the hero when the API has none) open here too.
    const all = live.length > 0 ? live : newsItems;
    const item = all.find((story) => story.id === params.newsId);
    if (!item) throw notFound();
    return { item, all };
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
