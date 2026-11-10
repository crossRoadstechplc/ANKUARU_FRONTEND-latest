import { createFileRoute } from "@tanstack/react-router";

import { ValueCalculatorPage } from "@/features/admin/pages/trends/value-calculator-page";
import { adminPageMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/admin/trends/calculator")({
  head: () => pageHead(adminPageMeta("Value calculator")),
  component: ValueCalculatorPage,
});
