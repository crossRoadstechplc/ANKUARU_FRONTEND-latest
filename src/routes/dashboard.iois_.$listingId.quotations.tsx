import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { RequestQuotationsPage } from "@/features/negotiation/pages/request-quotations-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/iois_/$listingId/quotations")({
  head: () => pageHead(dashboardMeta.requestQuotations),
  pendingComponent: DashboardContentSkeleton,
  component: RequestQuotationsRoute,
});

function RequestQuotationsRoute() {
  const { listingId } = Route.useParams();
  return <RequestQuotationsPage listingId={listingId} />;
}
