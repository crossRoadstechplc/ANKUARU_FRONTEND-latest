import { SignInRequiredError } from "@/features/auth/components/sign-in-required";
import { readSession } from "@/features/auth/lib/session";

/**
 * `beforeLoad` for pages only signed-in visitors may open. The session lives in
 * the browser, so the route must also set `ssr: false`. Signed-out visitors stay
 * on the page: its error component (`signInRouteError`) shows the sign-in modal.
 */
export function requireSession() {
  if (!readSession()) throw new SignInRequiredError();
}
