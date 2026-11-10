import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { useSession } from "@/features/auth/hooks/use-session";

/**
 * Shows its children only to signed-in visitors. Everyone else is sent to sign in
 * and comes straight back to the page they asked for.
 */
export function RequireSignIn({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const navigate = useNavigate();
  const href = useRouterState({ select: (state) => state.location.href });

  useEffect(() => {
    if (status === "signed-out") {
      void navigate({ to: "/login", search: { next: href }, replace: true });
    }
  }, [status, navigate, href]);

  if (status !== "signed-in") {
    return (
      <div className="theme-digital grid min-h-dvh place-items-center bg-t-bg" role="status">
        <span className="h-10 w-10 animate-spin rounded-full border-4 border-t-soft border-t-t-primary" />
        <span className="sr-only">Checking your account…</span>
      </div>
    );
  }
  return <>{children}</>;
}
