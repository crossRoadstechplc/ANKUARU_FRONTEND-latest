import { createFileRoute, notFound } from "@tanstack/react-router";

import { fetchPublicPost } from "@/features/admin/api/content.api";
import { SignInGate } from "@/features/auth/components/sign-in-gate";
import { loadSignedIn } from "@/features/auth/lib/require-session";
import { PublishedContentDetailPage } from "@/features/marketplace/pages/published-content-detail-page";
import { ApiRequestError } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import { pageHead } from "@/shared/meta";

/** Full details are for signed-in accounts; signed-out visitors sign in here, in a modal. */
export const Route = createFileRoute("/events_/$eventId")({
  ssr: false,
  loader: ({ context, params }) =>
    loadSignedIn(async () => {
      try {
        const item = await context.queryClient.ensureQueryData({
          queryKey: [...queryKeys.content.events, params.eventId],
          queryFn: () => fetchPublicPost("events", params.eventId),
        });
        return { item };
      } catch (error) {
        if (error instanceof ApiRequestError && error.status === 404) throw notFound();
        throw error;
      }
    }),
  head: ({ loaderData }) =>
    pageHead(
      loaderData && !loaderData.locked
        ? { title: loaderData.item.title, description: loaderData.item.summary }
        : { title: "Event", description: "Published event details." },
    ),
  component: EventDetailRoute,
});

function EventDetailRoute() {
  const data = Route.useLoaderData();
  return data.locked ? (
    <SignInGate />
  ) : (
    <PublishedContentDetailPage item={data.item} kind="event" />
  );
}
