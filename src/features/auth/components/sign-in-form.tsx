import { zodResolver } from "@hookform/resolvers/zod";
import { LockKeyhole, Mail } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { signIn } from "@/features/auth/api/auth.api";
import type { AccountUser } from "@/features/auth/lib/session";
import { signInSchema, type SignInValues } from "@/features/auth/schemas/auth.schema";

import { AuthField } from "./auth-field";
import { FormAlert } from "./form-alert";
import { SubmitButton } from "./submit-button";
import { useLanguage } from "@/shared/i18n/use-language";

type SignInFormProps = {
  /** Runs after signing in; throwing shows its message as the form's error. */
  onSignedIn: (user: AccountUser) => void | Promise<void>;
  emailLabel?: string;
  submitLabel?: string;
};

export function SignInForm({
  onSignedIn,
  emailLabel,
  submitLabel,
}: SignInFormProps) {
  const { t } = useLanguage();
  const [failure, setFailure] = useState("");
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ email, password }) => {
    setFailure("");
    try {
      await onSignedIn(await signIn(email, password));
    } catch (error) {
      setFailure(error instanceof Error ? error.message : t("api.generic"));
    }
  });

  return (
    <form className="mt-6 space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <AuthField
        label={emailLabel ?? t("common.email")}
        icon={Mail}
        type="email"
        autoComplete="email"
        placeholder={t("auth.emailPlaceholder")}
        error={errors.email?.message}
        {...form.register("email")}
      />
      <AuthField
        label={t("auth.password")}
        icon={LockKeyhole}
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...form.register("password")}
      />
      <FormAlert message={failure} />
      <SubmitButton pending={isSubmitting} label={submitLabel ?? t("common.signIn")} />
    </form>
  );
}
