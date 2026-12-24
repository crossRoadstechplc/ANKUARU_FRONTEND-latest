import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { AdminDealsPage } from "@/features/admin/pages/admin-deals-page";
import { adminMeta, pageHead } from "@/shared/meta";

const searchSchema = z.object({
  tab: z.enum(["quotations", "offers", "orders"]).optional().catch(undefined),
});

export const Route = createFileRoute("/admin/deals")({
  validateSearch: searchSchema,
  head: () => pageHead(adminMeta.deals),
  component: DealsRoute,
});

function DealsRoute() {
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <AdminDealsPage
      tab={tab ?? "quotations"}
      onTab={(next) =>
        void navigate({ search: next === "quotations" ? {} : { tab: next }, replace: true })
      }
    />
  );
}
