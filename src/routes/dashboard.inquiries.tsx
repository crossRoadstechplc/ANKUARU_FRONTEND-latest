import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { MessagesPage, validateMessagesSearch } from "@/features/negotiation/pages/messages-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/inquiries")({
  validateSearch: validateMessagesSearch,
  head: () => pageHead(dashboardMeta.inquiries),
  pendingComponent: DashboardContentSkeleton,
  component: MessagesListRoute,
});

function MessagesListRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <MessagesPage
      search={search}
      onBox={(box) => void navigate({ search: box === "archived" ? { box } : {} })}
    />
  );
}
