import { createFileRoute } from "@tanstack/react-router";

import { NewsPage } from "@/features/marketplace/pages/news-page";
import { validateNewsSearch } from "@/features/marketplace/schemas/search-params.schema";
import { marketplaceMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/news")({
  validateSearch: validateNewsSearch,
  head: () => pageHead(marketplaceMeta.news),
  component: NewsPage,
});
