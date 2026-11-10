import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/digital")({
  beforeLoad: ({ location }) => {
    throw redirect({
      href: `/${location.searchStr}${location.hash ? `#${location.hash}` : ""}`,
      replace: true,
    });
  },
});
