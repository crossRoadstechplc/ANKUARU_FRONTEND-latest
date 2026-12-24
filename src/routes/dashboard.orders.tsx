import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { OrdersPage } from "@/features/negotiation/pages/orders-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/orders")({
  head: () => pageHead(dashboardMeta.orders),
  pendingComponent: DashboardContentSkeleton,
  component: OrdersPage,
});
