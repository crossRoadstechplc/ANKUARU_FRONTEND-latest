import { getRouteApi } from "@tanstack/react-router";

import { PublishedContentDetailPage } from "@/features/marketplace/pages/published-content-detail-page";

const route = getRouteApi("/tenders_/$tenderId");

export function TenderDetailPage() {
  const { item } = route.useLoaderData();
  return <PublishedContentDetailPage item={item} kind="tender" />;
}
