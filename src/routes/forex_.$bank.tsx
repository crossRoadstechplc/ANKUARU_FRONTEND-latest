import { createFileRoute } from "@tanstack/react-router";

import { BankForexPage } from "@/features/marketplace/pages/bank-forex-page";
import { pageHead } from "@/shared/meta";

export const Route = createFileRoute("/forex_/$bank")({
  head: ({ params }) =>
    pageHead({
      title: `${params.bank} forex rates`,
      description: `${params.bank}'s daily USD / ETB buying and selling rates and history.`,
    }),
  component: BankForexRoute,
});

function BankForexRoute() {
  const { bank } = Route.useParams();
  return <BankForexPage bank={bank} />;
}
