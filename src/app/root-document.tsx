import { HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { PageLoader } from "@/shared/components/layout/page-loader";

/** The HTML document every page renders inside. */
export function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {/* Covers the page from the first paint until the app is ready. */}
        <PageLoader />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-white focus:p-4 focus:text-t-ink"
        >
          Skip to content
        </a>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
