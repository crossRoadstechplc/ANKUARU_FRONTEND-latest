import { getRouteApi, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { signOut } from "@/features/auth/api/auth.api";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { RegisterForm } from "@/features/auth/components/register-form";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { TelegramSignIn } from "@/features/auth/components/telegram-sign-in";
import { useSession } from "@/features/auth/hooks/use-session";
import type { AccountUser } from "@/features/auth/lib/session";
import { isStaffRole } from "@/features/admin/lib/roles";

const route = getRouteApi("/login");

const copy = {
  "sign-in": { title: "Sign in", switchPrompt: "No account?", switchAction: "Create one" },
  register: { title: "Create account", switchPrompt: "Have an account?", switchAction: "Sign in" },
};

export function LoginPage() {
  const [mode, setMode] = useState<"sign-in" | "register">("sign-in");
  /** While a first Telegram sign-in is being finished, the email forms step aside. */
  const [telegramStep, setTelegramStep] = useState(false);
  const { next } = route.useSearch();
  const router = useRouter();
  const { user } = useSession();
  const text = copy[mode];
  const goAfterSignIn = async (account: AccountUser) => {
    if (isStaffRole(account.account_role)) {
      await signOut();
      throw new Error("Admin accounts must sign in through the admin portal.");
    }
    router.history.push(next ?? "/dashboard");
  };
  const goAfterRegistration = () => router.history.push(next ?? "/dashboard");

  return (
    <AuthLayout
      variant="trader"
      title={text.title}
      wide={mode === "register"}
      footer={
        <>
          {text.switchPrompt}{" "}
          <button
            type="button"
            onClick={() => setMode(mode === "register" ? "sign-in" : "register")}
            className="font-medium text-t-primary hover:underline"
          >
            {text.switchAction}
          </button>
        </>
      }
    >
      {user && (
        <div
          className="mt-5 flex items-center justify-between gap-3 rounded-lg bg-t-soft px-3 py-2.5 text-sm"
          role="status"
        >
          <span className="min-w-0 truncate">
            {isStaffRole(user.account_role)
              ? `Admin account signed in as ${user.display_name}`
              : `Signed in as ${user.display_name}`}
          </span>
          <span className="flex shrink-0 gap-3">
            <Link
              to={isStaffRole(user.account_role) ? "/admin/login" : "/dashboard"}
              className="font-medium text-t-primary hover:underline"
            >
              {isStaffRole(user.account_role) ? "Admin sign in" : "Continue"}
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="font-medium text-t-muted hover:text-t-ink"
            >
              Sign out
            </button>
          </span>
        </div>
      )}

      {!telegramStep &&
        (mode === "register" ? (
          <RegisterForm onRegistered={goAfterRegistration} />
        ) : (
          <SignInForm onSignedIn={goAfterSignIn} />
        ))}
      <TelegramSignIn onSignedIn={goAfterRegistration} onStepChange={setTelegramStep} />
    </AuthLayout>
  );
}
