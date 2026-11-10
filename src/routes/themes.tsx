import { createFileRoute } from "@tanstack/react-router";

import { ThemesPage } from "@/features/showcase/pages/themes-page";
import { showcaseMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/themes")({
  head: () => pageHead(showcaseMeta.themes),
  component: ThemesPage,
});
