import { SignInLink } from "@/features/auth/components/sign-in-link";

import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { PostingForm } from "@/features/marketplace/components/posting-form";
import { useSignedIn } from "@/features/auth/hooks/use-session";
import { postingPath } from "@/features/auth/lib/session";
import type { PostIntent } from "@/features/marketplace/types/commodity";
import { useLanguage } from "@/shared/i18n/use-language";

export function DashboardListingForm({ intent }: { intent?: PostIntent }) {
  const { t } = useLanguage();
  const signedIn = useSignedIn();

  return (
    <DashPanel title={t("lf.details")} className="mx-auto w-full max-w-4xl">
      <div className="mx-auto w-full max-w-3xl">
        {signedIn ? (
          <PostingForm key={intent ?? "all"} {...(intent ? { initialIntent: intent } : {})} />
        ) : (
          <>
            <p className="text-sm text-t-muted">{t("lf.signIn")}</p>
            <SignInLink
              next={postingPath(intent)}
              className="ank-btn mt-4 inline-flex min-h-11 items-center rounded-xl bg-t-cta px-5 py-3 text-sm font-semibold text-white"
            >
              {t("lf.signInToPost")}
            </SignInLink>
          </>
        )}
      </div>
    </DashPanel>
  );
}
