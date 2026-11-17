import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Phone } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { phoneSignIn, requestPhoneOtp } from "@/features/auth/api/auth.api";
import type { AccountUser } from "@/features/auth/lib/session";
import {
  phoneCodePattern,
  phoneSignInSchema,
  type PhoneSignInValues,
} from "@/features/auth/schemas/auth.schema";

import { AuthField } from "./auth-field";
import { FormAlert } from "./form-alert";
import { SubmitButton } from "./submit-button";

/**
 * Trader sign-in: a phone number, then the 6-digit code sent to it. A number
 * without an account gets one on its first sign-in; there is no sign-up form.
 */
export function PhoneSignInForm({
  onSignedIn,
}: {
  /** Runs after signing in; throwing shows its message as the form's error. */
  onSignedIn: (user: AccountUser) => void | Promise<void>;
}) {
  const [failure, setFailure] = useState("");
  /** The number the code was sent to, as the API normalised it; empty until then. */
  const [sentTo, setSentTo] = useState("");
  const [developmentCode, setDevelopmentCode] = useState("");
  const [sending, setSending] = useState(false);
  const form = useForm<PhoneSignInValues>({
    resolver: zodResolver(phoneSignInSchema),
    defaultValues: { phone: "", phone_otp: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const sendCode = async (phone: string) => {
    setFailure("");
    setSending(true);
    try {
      const result = await requestPhoneOtp(phone);
      setSentTo(result.phone);
      setDevelopmentCode(result.development_code ?? "");
      form.setValue("phone_otp", "");
      form.setFocus("phone_otp");
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Unable to send your code.");
    } finally {
      setSending(false);
    }
  };

  const submit = form.handleSubmit(async ({ phone, phone_otp }) => {
    if (!sentTo) return sendCode(phone);
    if (!phoneCodePattern.test(phone_otp)) {
      form.setError("phone_otp", { message: "Enter the 6-digit code sent to your phone." });
      return;
    }
    setFailure("");
    try {
      await onSignedIn(await phoneSignIn(sentTo, phone_otp));
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Something went wrong. Try again.");
    }
  });

  const changeNumber = () => {
    setSentTo("");
    setDevelopmentCode("");
    setFailure("");
    form.setValue("phone_otp", "");
    form.clearErrors();
  };

  return (
    <form className="mt-6 space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <AuthField
        label="Phone number"
        icon={Phone}
        type="tel"
        autoComplete="tel"
        placeholder="+251 9… or 09…"
        readOnly={Boolean(sentTo)}
        error={errors.phone?.message}
        {...form.register("phone")}
      />

      {sentTo && (
        <>
          <p className="text-xs text-t-success" role="status">
            Enter the 6-digit code sent to {sentTo}.{" "}
            <button
              type="button"
              onClick={changeNumber}
              className="font-medium text-t-primary hover:underline"
            >
              Change number
            </button>
          </p>
          {developmentCode && (
            <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Local development code: <strong className="font-mono">{developmentCode}</strong>
            </p>
          )}
          <AuthField
            label="Verification code"
            icon={KeyRound}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="6-digit code"
            error={errors.phone_otp?.message}
            {...form.register("phone_otp")}
          />
        </>
      )}

      <FormAlert message={failure} />
      <SubmitButton
        pending={isSubmitting || sending}
        label={sentTo ? "Sign in" : "Send code"}
      />
      {sentTo && (
        <button
          type="button"
          onClick={() => void sendCode(sentTo)}
          disabled={sending || isSubmitting}
          className="block w-full text-center text-sm text-t-muted hover:text-t-ink disabled:opacity-50"
        >
          Send a new code
        </button>
      )}
    </form>
  );
}
