import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

/**
 * Layout for /explore/* — open to everyone, so guests can browse the marketplace.
 * Contacting sellers and posting still ask for sign-in on their own.
 * Exact /explore redirects to Explore Offers.
 */
export const Route = createFileRoute("/explore")({
  beforeLoad: ({ location }) => {
    if (location.pathname === "/explore" || location.pathname === "/explore/") {
      throw redirect({ to: "/explore/offers" });
    }
  },
  component: Outlet,
});
