import type { ErrorComponentProps } from "@tanstack/react-router";

import { RouteErrorPage } from "@/app/route-fallbacks";
import { MarketplaceShell } from "@/features/marketplace/components/shell/marketplace-shell";

import { SignInRequired, SignInRequiredError } from "./sign-in-required";

/** `errorComponent` for pages behind `requireSession`: sign in right here, or a normal error. */
export function SignInRouteError(props: ErrorComponentProps) {
  if (props.error instanceof SignInRequiredError) {
    return (
      <MarketplaceShell width="narrow">
        <SignInRequired message="Sign in to read the full details." />
      </MarketplaceShell>
    );
  }
  return <RouteErrorPage {...props} />;
}
