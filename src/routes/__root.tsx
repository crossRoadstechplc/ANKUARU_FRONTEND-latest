import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext } from "@tanstack/react-router";

import { AppRoot } from "@/app/app-root";
import { RootDocument } from "@/app/root-document";
import { NotFoundPage, RouteErrorPage } from "@/app/route-fallbacks";
import { pageHead, SITE_NAME, siteMeta } from "@/shared/meta";

import appCss from "../styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "author", content: SITE_NAME },
      ...pageHead(siteMeta).meta,
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/ankuaru-icon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootDocument,
  component: AppRoot,
  notFoundComponent: NotFoundPage,
  errorComponent: RouteErrorPage,
});
