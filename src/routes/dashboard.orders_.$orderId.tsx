import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { OrderDetailPage } from "@/features/negotiation/pages/order-detail-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/orders_/$orderId")({
  head: () => pageHead(dashboardMeta.order),
  pendingComponent: DashboardContentSkeleton,
  component: OrderDetailRoute,
});

function OrderDetailRoute() {
  const { orderId } = Route.useParams();
  return <OrderDetailPage key={orderId} orderId={orderId} />;
}
