import { createFileRoute, notFound } from "@tanstack/react-router";

import { SignInRouteError } from "@/features/auth/components/sign-in-route-error";
import { requireSession } from "@/features/auth/lib/require-session";
import { marketPostQuery } from "@/features/marketplace/hooks/use-market-posts";
import { productLabel } from "@/features/marketplace/lib/commodity-labels";
import { OfferPage } from "@/features/marketplace/pages/offer-page";
import { OfferPageSkeleton } from "@/features/marketplace/pages/offer-page-skeleton";
import { marketplaceMeta, offerMeta, pageHead } from "@/shared/meta";

/** Product details are for signed-in accounts; signed-out visitors sign in here, in a modal. */
export const Route = createFileRoute("/explore/offers/$postId")({
  ssr: false,
  beforeLoad: requireSession,
  errorComponent: SignInRouteError,
  loader: async ({ context, params }) => {
    const post = await context.queryClient.ensureQueryData(marketPostQuery(params.postId));
    if (!post) throw notFound();
    return { post };
  },
  head: ({ loaderData }) =>
    pageHead(loaderData ? offerMeta(productLabel(loaderData.post)) : marketplaceMeta.offer),
  pendingComponent: OfferPageSkeleton,
  component: OfferPage,
});
