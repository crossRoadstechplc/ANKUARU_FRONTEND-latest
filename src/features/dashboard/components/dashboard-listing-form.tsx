import { SignInLink } from "@/features/auth/components/sign-in-link";
import { Link } from "@tanstack/react-router";

import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { PostingForm } from "@/features/marketplace/components/posting-form";
import { useSignedIn } from "@/features/auth/hooks/use-session";
import { postingPath } from "@/features/auth/lib/session";
import type { PostIntent } from "@/features/marketplace/types/commodity";

export function DashboardListingForm({ intent }: { intent?: PostIntent }) {
  const signedIn = useSignedIn();

  return (
    <DashPanel title="Listing details" className="mx-auto w-full max-w-4xl">
      <div className="mx-auto w-full max-w-3xl">
        {signedIn ? (
          <>
            <p className="mb-4 text-sm leading-6 text-t-muted">
              Follow the steps to share what you need or what you have available. You can review
              everything before submitting.
            </p>
            <PostingForm key={intent ?? "all"} {...(intent ? { initialIntent: intent } : {})} />
          </>
        ) : (
          <>
            <p className="text-sm text-t-muted">Sign in to create a listing in your dashboard.</p>
            <SignInLink
              next={postingPath(intent)}
              className="ank-btn mt-4 inline-flex min-h-11 items-center rounded-xl bg-t-cta px-5 py-3 text-sm font-semibold text-white"
            >
              Sign in to post
            </SignInLink>
          </>
        )}
      </div>
    </DashPanel>
  );
}
