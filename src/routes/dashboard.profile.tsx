import { createFileRoute, redirect } from "@tanstack/react-router";

import { DashboardContentSkeleton } from "@/features/dashboard/components/skeletons/dashboard-skeletons";
import { ProfilePage } from "@/features/dashboard/pages/profile-page";
import { validateIntentSearch } from "@/features/marketplace/schemas/search-params.schema";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/profile")({
  validateSearch: validateIntentSearch,
  // Old links opened the posting form as a section of this page.
  beforeLoad: ({ location, search }) => {
    if (location.hash === "post-listing") {
      throw redirect({
        to: "/dashboard/post-listing",
        search: search.intent ? { intent: search.intent } : {},
        hash: "",
        replace: true,
      });
    }
  },
  head: () => pageHead(dashboardMeta.profile),
  pendingComponent: DashboardContentSkeleton,
  component: ProfilePage,
});
