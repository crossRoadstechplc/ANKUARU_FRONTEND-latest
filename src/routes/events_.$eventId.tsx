import { createFileRoute, notFound } from "@tanstack/react-router";

import { fetchPublicPost } from "@/features/admin/api/content.api";
import { PublishedContentDetailPage } from "@/features/marketplace/pages/published-content-detail-page";
import { ApiRequestError } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import { pageHead } from "@/shared/meta";

export const Route = createFileRoute("/events_/$eventId")({
  loader: async ({ context, params }) => {
    let item;
    try {
      item = await context.queryClient.ensureQueryData({
        queryKey: [...queryKeys.content.events, params.eventId],
        queryFn: () => fetchPublicPost("events", params.eventId),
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
        : { title: "Event", description: "Published event details." },
    ),
  component: EventDetailRoute,
});

function EventDetailRoute() {
  const { item } = Route.useLoaderData();
  return <PublishedContentDetailPage item={item} kind="event" />;
}
