import { createFileRoute } from "@tanstack/react-router";

import { PostListingPage } from "@/features/dashboard/pages/post-listing-page";
import { validateIntentSearch } from "@/features/marketplace/schemas/search-params.schema";
import { dashboardMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/post-listing")({
  validateSearch: validateIntentSearch,
  head: () => pageHead(dashboardMeta.postListing),
  component: PostListingPage,
});
