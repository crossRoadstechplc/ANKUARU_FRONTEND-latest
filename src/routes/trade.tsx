import { createFileRoute } from "@tanstack/react-router";

import { TradePage } from "@/features/showcase/pages/trade-page";
import { showcaseMeta, pageHead } from "@/shared/meta";

export const Route = createFileRoute("/trade")({
  head: () => pageHead(showcaseMeta.trade),
  component: TradePage,
});
