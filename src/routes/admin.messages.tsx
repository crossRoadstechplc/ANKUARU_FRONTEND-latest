import { createFileRoute } from "@tanstack/react-router";

import { ContactMessagesPage } from "@/features/admin/pages/contact-messages-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/messages")({
  head: () => pageHead(adminPageMeta("Contact messages")),
  component: ContactMessagesPage,
});
