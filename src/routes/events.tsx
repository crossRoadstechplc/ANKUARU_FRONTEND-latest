import { createFileRoute } from "@tanstack/react-router";

import { EventsPage } from "@/features/marketplace/pages/events-page";
import { pageHead } from "@/shared/meta";

export const Route = createFileRoute("/events")({
  head: () =>
    pageHead({
      title: "Events",
      description: "Trade forums, expos and industry events across the Ethiopian commodity market.",
    }),
  component: EventsPage,
});
