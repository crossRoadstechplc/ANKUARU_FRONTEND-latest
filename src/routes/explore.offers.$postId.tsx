import { createFileRoute, notFound } from "@tanstack/react-router";

import { SignInGate } from "@/features/auth/components/sign-in-gate";
import { loadSignedIn } from "@/features/auth/lib/require-session";
import { marketPostQuery } from "@/features/marketplace/hooks/use-market-posts";
import { productLabel } from "@/features/marketplace/lib/commodity-labels";
import { OfferPage } from "@/features/marketplace/pages/offer-page";
import { OfferPageSkeleton } from "@/features/marketplace/pages/offer-page-skeleton";
import { marketplaceMeta, offerMeta, pageHead } from "@/shared/meta";

/** Product details are for signed-in accounts; signed-out visitors sign in here, in a modal. */
export const Route = createFileRoute("/explore/offers/$postId")({
  ssr: false,
  loader: ({ context, params }) =>
    loadSignedIn(async () => {
      const post = await context.queryClient.ensureQueryData(marketPostQuery(params.postId));
      if (!post) throw notFound();
      return { post };
    }),
  head: ({ loaderData }) =>
    pageHead(
      loaderData && !loaderData.locked
        ? offerMeta(productLabel(loaderData.post))
        : marketplaceMeta.offer,
    ),
  pendingComponent: OfferPageSkeleton,
  component: OfferRoute,
});

function OfferRoute() {
  const data = Route.useLoaderData();
  return data.locked ? <SignInGate /> : <OfferPage post={data.post} />;
}
