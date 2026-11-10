import { createFileRoute } from "@tanstack/react-router";

import { CommodityAnalyticsPage } from "@/features/admin/pages/analytics/commodity-analytics-page";
import { COMMODITY_SECTIONS } from "@/features/admin/demo/demo-insights";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/analytics/$section")({
  head: ({ params }) =>
    pageHead(
      adminPageMeta(
        `${COMMODITY_SECTIONS.find((section) => section.slug === params.section)?.label ?? "Commodity"} analytics`,
      ),
    ),
  component: function CommodityAnalyticsRoute() {
    const { section } = Route.useParams();
    return <CommodityAnalyticsPage key={section} section={section} />;
  },
});
