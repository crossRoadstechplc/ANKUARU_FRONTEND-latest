import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { RequireSignIn } from "@/features/auth/components/require-sign-in";

/** Layout for /explore/* (signed-in traders only) — exact /explore redirects to Explore Offers. */
export const Route = createFileRoute("/explore")({
  beforeLoad: ({ location }) => {
    if (location.pathname === "/explore" || location.pathname === "/explore/") {
      throw redirect({ to: "/explore/offers" });
    }
  },
  component: ExploreLayout,
});

function ExploreLayout() {
  return (
    <RequireSignIn>
      <Outlet />
    </RequireSignIn>
  );
}
