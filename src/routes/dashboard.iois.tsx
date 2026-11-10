import { createFileRoute, redirect } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { MyListingsPage } from "@/features/dashboard/pages/my-listings-page";
import { validateListingWorkspaceSearch } from "@/features/marketplace/schemas/search-params.schema";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/iois")({
  validateSearch: validateListingWorkspaceSearch,
  beforeLoad: ({ location, search }) => {
    if (new URLSearchParams(location.searchStr).get("create") === "1") {
      throw redirect({
        to: "/dashboard/post-listing",
        search: search.intent ? { intent: search.intent } : {},
        replace: true,
      });
    }
  },
  head: () => pageHead(dashboardMeta.listings),
  pendingComponent: DashboardContentSkeleton,
  component: MyListingsPage,
});
