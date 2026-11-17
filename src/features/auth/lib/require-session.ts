import { redirect } from "@tanstack/react-router";

import { readSession } from "@/features/auth/lib/session";

/**
 * `beforeLoad` for pages only signed-in visitors may open. The session lives in
 * the browser, so the route must also set `ssr: false`; signed-out visitors go
 * to sign in and come straight back afterwards.
 */
export function requireSession({ location }: { location: { href: string } }) {
  if (!readSession()) {
    throw redirect({ to: "/login", search: { next: location.href }, replace: true });
  }
}
