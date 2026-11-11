import { createFileRoute } from "@tanstack/react-router";
import { ContentSubmissionsPage } from "@/features/dashboard/pages/content-submissions-page";
import { pageHead } from "@/shared/meta";

export const Route = createFileRoute("/dashboard/tenders")({
  head: () => pageHead({ title: "My tenders", description: "Submit tenders for admin review and track their status." }),
  component: () => <ContentSubmissionsPage key="Tender" kind="Tender" />,
});
