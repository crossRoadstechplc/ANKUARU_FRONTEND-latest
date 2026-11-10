import { createFileRoute, redirect } from "@tanstack/react-router";

import { validateIntentSearch } from "@/features/marketplace/schemas/search-params.schema";

/** Keep existing posting links working inside the user's dashboard. */
export const Route = createFileRoute("/post")({
  validateSearch: validateIntentSearch,
  beforeLoad: ({ search }) => {
    throw redirect({
      to: "/dashboard/post-listing",
      search: search.intent ? { intent: search.intent } : {},
      replace: true,
    });
  },
});
