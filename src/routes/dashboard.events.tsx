import { createFileRoute } from "@tanstack/react-router";
import { ContentSubmissionsPage } from "@/features/dashboard/pages/content-submissions-page";
import { pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/events")({
  head: () => pageHead({ title: "My events", description: "Submit events for admin review and track their status." }),
  component: () => <ContentSubmissionsPage key="Event" kind="Event" />,
});
