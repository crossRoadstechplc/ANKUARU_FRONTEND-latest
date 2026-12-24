import { createFileRoute } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { MessagesPage, validateMessagesSearch } from "@/features/negotiation/pages/messages-page";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/inquiries_/$inquiryId")({
  validateSearch: validateMessagesSearch,
  head: () => pageHead(dashboardMeta.inquiry),
  pendingComponent: DashboardContentSkeleton,
  component: MessagesThreadRoute,
});

function MessagesThreadRoute() {
  const { inquiryId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <MessagesPage
      selectedId={inquiryId}
      search={search}
      // Switching box leaves the open thread: it may not be in the other list.
      onBox={(box) =>
        void navigate({ to: "/dashboard/inquiries", search: box === "archived" ? { box } : {} })
      }
    />
  );
}
