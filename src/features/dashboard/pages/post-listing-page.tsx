import { getRouteApi } from "@tanstack/react-router";

import { DashboardListingForm } from "@/features/dashboard/components/dashboard-listing-form";
import { PageHeader } from "@/features/dashboard/components/ui/workspace";
import { useLanguage } from "@/shared/i18n/use-language";

const route = getRouteApi("/dashboard/post-listing");

export function PostListingPage() {
  const { t } = useLanguage();
  const { intent } = route.useSearch();
  return (
    <div className="mx-auto w-full max-w-4xl">
      <PageHeader
        title={t("ptitle.createListing")}
        subtitle={undefined}
        back={{ to: "/dashboard/iois", label: t("lf.backToListings") }}
      />
      <DashboardListingForm {...(intent ? { intent } : {})} />
    </div>
  );
}
