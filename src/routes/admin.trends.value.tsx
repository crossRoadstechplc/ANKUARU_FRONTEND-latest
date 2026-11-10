import { createFileRoute } from "@tanstack/react-router";

import { ValueTrendPage } from "@/features/admin/pages/trends/value-trend-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/trends/value")({
  head: () => pageHead(adminPageMeta("Value trend")),
  component: ValueTrendPage,
});
