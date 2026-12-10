import { createFileRoute } from "@tanstack/react-router";

import { AboutPage } from "@/features/marketplace/pages/about-page";
import { marketplaceMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/about")({
  head: () => pageHead(marketplaceMeta.about),
  component: AboutPage,
});
