import type { AnchorHTMLAttributes, MouseEvent } from "react";

import { openSignIn } from "@/features/auth/stores/sign-in-modal-store";

type SignInLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  /** Where to go after signing in; leave out to stay on this page. */
  next?: string | undefined;
};

/**
 * A "Sign in" link that opens the sign-in modal instead of leaving the page.
 * It is still a real link to /login, for new tabs and before the app has loaded.
 */
export function SignInLink({ next, onClick, ...props }: SignInLinkProps) {
  const href = next ? `/login?next=${encodeURIComponent(next)}` : "/login";
  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    // Let modified clicks (new tab / window) follow the link.
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.button !== 0
    )
      return;
    event.preventDefault();
    openSignIn("sign_in_link", next ?? null);
  };
  return <a href={href} onClick={open} {...props} />;
}
