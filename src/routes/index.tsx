import { createFileRoute } from "@tanstack/react-router";

import { HomePage } from "@/features/marketplace/pages/home-page";
import { validateHomeSearch } from "@/features/marketplace/schemas/search-params.schema";
import { marketplaceMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/")({
  validateSearch: validateHomeSearch,
  head: () => pageHead(marketplaceMeta.home),
  component: HomePage,
});
