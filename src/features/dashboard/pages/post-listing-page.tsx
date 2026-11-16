import { getRouteApi } from "@tanstack/react-router";

import { DashboardListingForm } from "@/features/dashboard/components/dashboard-listing-form";
import { PageHeader } from "@/features/dashboard/components/ui/workspace";

const route = getRouteApi("/dashboard/post-listing");

export function PostListingPage() {
  const { intent } = route.useSearch();
  return (
    <div className="mx-auto w-full max-w-4xl">
      <PageHeader
        title="Create a listing"
        subtitle={undefined}
        back={{ to: "/dashboard/iois", label: "Back to my listings" }}
      />
      <DashboardListingForm {...(intent ? { intent } : {})} />
    </div>
  );
}
