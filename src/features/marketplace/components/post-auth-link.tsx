import { SignInLink } from "@/features/auth/components/sign-in-link";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { useSignedIn } from "@/features/auth/hooks/use-session";
import { postingPath } from "@/features/auth/lib/session";
import type { PostIntent } from "@/features/marketplace/types/commodity";

type PostAuthLinkProps = {
  intent?: PostIntent;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
};

/** Browse is public; posting requires a sign-in. */
export function PostAuthLink({ intent, className, children, onClick }: PostAuthLinkProps) {
  const signedIn = useSignedIn();

  if (signedIn) {
    return (
      <Link
        to="/dashboard/post-listing"
        search={intent ? { intent } : {}}
        className={className}
        onClick={onClick}
      >
        {children}
      </Link>
    );
  }

  return (
    <SignInLink next={postingPath(intent)} className={className} onClick={onClick}>
      {children}
    </SignInLink>
  );
}
