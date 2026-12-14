import { createFileRoute } from "@tanstack/react-router";

import { ResourceDetailPage } from "@/features/marketplace/pages/resources-page";
import { pageHead } from "@/shared/meta";

/** One resource in full; the file itself is shared on request. */
export const Route = createFileRoute("/resources_/$resourceId")({
  head: () =>
    pageHead({
      title: "Resource",
      description: "A market report, guide, regulation or video, shared on request.",
    }),
  component: ResourceDetailRoute,
});

function ResourceDetailRoute() {
  const { resourceId } = Route.useParams();
  return <ResourceDetailPage resourceId={resourceId} />;
}
