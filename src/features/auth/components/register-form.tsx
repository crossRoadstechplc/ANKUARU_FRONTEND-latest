import { zodResolver } from "@hookform/resolvers/zod";
import { LockKeyhole, Mail, MapPin, Phone, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { register as registerAccount, requestPhoneOtp } from "@/features/auth/api/auth.api";
import { registerSchema, type RegisterValues } from "@/features/auth/schemas/auth.schema";

import { AuthField } from "./auth-field";
import { FormAlert } from "./form-alert";
import { SubmitButton } from "./submit-button";

export function RegisterForm({ onRegistered }: { onRegistered: () => void }) {
  const [failure, setFailure] = useState("");
  const [otpNotice, setOtpNotice] = useState("");
  const [developmentCode, setDevelopmentCode] = useState("");
  const [otpSentTo, setOtpSentTo] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      display_name: "",
      phone: "",
      city: "",
      phone_otp: "",
      role: "both",
      email: "",
      password: "",
    },
  });
  const { errors, isSubmitting } = form.formState;
  const phone = form.watch("phone");

  useEffect(() => {
    if (otpSentTo && phone.trim() !== otpSentTo) {
      setOtpSentTo("");
      setOtpNotice("");
      setDevelopmentCode("");
      form.setValue("phone_otp", "");
    }
  }, [phone, otpSentTo, form]);

  const sendCode = async () => {
    setFailure("");
    setOtpNotice("");
    if (!(await form.trigger("phone"))) return;
    setSendingOtp(true);
    try {
      const result = await requestPhoneOtp(form.getValues("phone"));
      const submittedPhone = form.getValues("phone").trim();
      setOtpSentTo(submittedPhone);
      setDevelopmentCode(result.development_code ?? "");
      setOtpNotice(`Enter the 6-digit code sent to ${result.phone}.`);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Unable to send your phone code.");
    } finally {
      setSendingOtp(false);
    }
  };

  const submit = form.handleSubmit(async (values) => {
    setFailure("");
    try {
      await registerAccount(values);
      onRegistered();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Something went wrong. Try again.");
    }
  });

  return (
    <form className="mt-6 space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <AuthField
        label="Full name"
        icon={UserRound}
        autoComplete="name"
        error={errors.display_name?.message}
        {...form.register("display_name")}
      />
      <AuthField
        label="Phone number"
        icon={Phone}
        type="tel"
        autoComplete="tel"
        placeholder="+251 9… or 09…"
        error={errors.phone?.message}
        {...form.register("phone")}
      />
      <AuthField
        label="City"
        icon={MapPin}
        autoComplete="address-level2"
        error={errors.city?.message}
        {...form.register("city")}
      />
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => void sendCode()}
          disabled={sendingOtp || isSubmitting || !phone.trim()}
          className="ank-btn min-h-10 rounded-lg border border-t-border px-4 text-sm font-semibold text-t-ink hover:bg-t-bg disabled:opacity-50"
        >
          {sendingOtp ? "Sending code…" : otpSentTo ? "Send another code" : "Verify phone number"}
        </button>
        {otpNotice && <p className="text-xs text-t-success" role="status">{otpNotice}</p>}
        {developmentCode && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Local development code: <strong className="font-mono">{developmentCode}</strong>
          </p>
        )}
      </div>
      <AuthField
        label="Phone verification code"
        icon={Phone}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="6-digit code"
        error={errors.phone_otp?.message}
        disabled={!otpSentTo}
        {...form.register("phone_otp")}
      />
      <label className="block text-sm font-medium">
        I trade as a
        <select
          className="mt-1.5 h-11 w-full rounded-lg border border-t-border bg-t-surface px-3 text-sm text-t-ink outline-none transition focus:border-t-primary focus:ring-4 focus:ring-t-primary/10"
          {...form.register("role")}
        >
          <option value="buyer">Buyer</option>
          <option value="seller">Seller</option>
          <option value="both">Buyer and seller</option>
        </select>
      </label>
      <AuthField
        label="Email"
        icon={Mail}
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        error={errors.email?.message}
        {...form.register("email")}
      />
      <AuthField
        label="Password"
        icon={LockKeyhole}
        type="password"
        autoComplete="new-password"
        placeholder="At least 12 characters"
        error={errors.password?.message}
        {...form.register("password")}
      />
      <FormAlert message={failure} />
      <SubmitButton pending={isSubmitting} label="Create account" disabled={!otpSentTo || otpSentTo !== phone.trim()} />
    </form>
  );
}
