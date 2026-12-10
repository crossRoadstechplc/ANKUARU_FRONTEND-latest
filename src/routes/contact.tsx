import { createFileRoute } from "@tanstack/react-router";

import { isContactTopic, type ContactTopic } from "@/features/contact/data/topics";
import { ContactPage } from "@/features/contact/pages/contact-page";
import { marketplaceMeta, pageHead } from "@/shared/meta";

/** `/contact?topic=partnership` opens the form on that topic. */
export const Route = createFileRoute("/contact")({
  validateSearch: (search: Record<string, unknown>): { topic?: ContactTopic | undefined } =>
    isContactTopic(search["topic"]) ? { topic: search["topic"] } : {},
  head: () => pageHead(marketplaceMeta.contact),
  component: ContactRoute,
});

function ContactRoute() {
  const { topic } = Route.useSearch();
  return <ContactPage topic={topic} />;
}
