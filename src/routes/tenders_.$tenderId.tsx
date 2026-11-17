import { createFileRoute, notFound } from "@tanstack/react-router";

import { fetchPublicPost } from "@/features/admin/api/content.api";
import { SignInRequiredError } from "@/features/auth/components/sign-in-required";
import { SignInRouteError } from "@/features/auth/components/sign-in-route-error";
import { requireSession } from "@/features/auth/lib/require-session";
import { TenderDetailPage } from "@/features/marketplace/pages/tender-detail-page";
import { ApiRequestError } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import { pageHead } from "@/shared/meta";

/** Full details are for signed-in accounts; signed-out visitors sign in here, in a modal. */
export const Route = createFileRoute("/tenders_/$tenderId")({
  ssr: false,
  beforeLoad: requireSession,
  errorComponent: SignInRouteError,
  loader: async ({ context, params }) => {
    let item;
    try {
      item = await context.queryClient.ensureQueryData({
        queryKey: [...queryKeys.content.tenders, params.tenderId],
        queryFn: () => fetchPublicPost("tenders", params.tenderId),
      });
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 404) throw notFound();
      // The session ran out or was revoked: sign in again, right here.
      if (error instanceof ApiRequestError && error.status === 401) throw new SignInRequiredError();
      throw error;
    }
    return { item };
  },
  head: ({ loaderData }) =>
    pageHead(
      loaderData
        ? { title: loaderData.item.title, description: loaderData.item.summary }
        : { title: "Tender", description: "Published tender details." },
    ),
  component: TenderDetailPage,
});
