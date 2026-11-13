import { zodResolver } from "@hookform/resolvers/zod";
import { BadgeCheck, LockKeyhole, Mail, MapPin, Phone, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import {
  checkPhoneOtp,
  register as registerAccount,
  requestPhoneOtp,
  type ClaimableProfile,
} from "@/features/auth/api/auth.api";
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
  // The code last checked against the API and the legacy profile it would claim.
  const [checkedCode, setCheckedCode] = useState("");
  const [claim, setClaim] = useState<ClaimableProfile | null>(null);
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
  const phoneOtp = form.watch("phone_otp");

  useEffect(() => {
    if (otpSentTo && phone.trim() !== otpSentTo) {
      setOtpSentTo("");
      setOtpNotice("");
      setDevelopmentCode("");
      setCheckedCode("");
      setClaim(null);
      form.setValue("phone_otp", "");
    }
  }, [phone, otpSentTo, form]);

  // Once a full code is entered, confirm it and find out whether this phone
  // number belongs to an imported profile the new account will claim.
  useEffect(() => {
    if (!otpSentTo || !/^\d{6}$/.test(phoneOtp) || phoneOtp === checkedCode) return;
    let cancelled = false;
    setCheckedCode(phoneOtp);
    checkPhoneOtp(otpSentTo, phoneOtp)
      .then(({ claimable_profile: profile }) => {
        if (cancelled) return;
        setClaim(profile);
        if (profile) {
          form.setValue("display_name", profile.display_name, { shouldValidate: true });
          if (profile.city) form.setValue("city", profile.city, { shouldValidate: true });
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setClaim(null);
        form.setError("phone_otp", {
          message: error instanceof Error ? error.message : "The phone code is invalid or expired.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [phoneOtp, otpSentTo, checkedCode, form]);

  const sendCode = async () => {
    setFailure("");
    setOtpNotice("");
    if (!(await form.trigger("phone"))) return;
    setSendingOtp(true);
    try {
      const result = await requestPhoneOtp(form.getValues("phone"));
      const submittedPhone = form.getValues("phone").trim();
      setOtpSentTo(submittedPhone);
      setCheckedCode("");
      setClaim(null);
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
    // Two columns from small screens up, so the longer form stays short; one column on phones.
    <form
      className="mt-6 grid gap-x-3 gap-y-4 sm:grid-cols-2"
      onSubmit={(event) => void submit(event)}
      noValidate
    >
      <AuthField
        label="Full name"
        icon={UserRound}
        autoComplete="name"
        error={errors.display_name?.message}
        readOnly={Boolean(claim)}
        {...form.register("display_name")}
      />
      <AuthField
        label="City"
        icon={MapPin}
        autoComplete="address-level2"
        error={errors.city?.message}
        readOnly={Boolean(claim?.city)}
        {...form.register("city")}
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
      <div className="sm:self-end">
        <button
          type="button"
          onClick={() => void sendCode()}
          disabled={sendingOtp || isSubmitting || !phone.trim()}
          className="ank-btn h-11 w-full rounded-lg border border-t-border px-4 text-sm font-semibold text-t-ink hover:bg-t-bg disabled:opacity-50"
        >
          {sendingOtp ? "Sending code…" : otpSentTo ? "Send another code" : "Verify phone number"}
        </button>
      </div>
      {(otpNotice || developmentCode) && (
        <div className="space-y-2 sm:col-span-2">
          {otpNotice && (
            <p className="text-xs text-t-success" role="status">
              {otpNotice}
            </p>
          )}
          {developmentCode && (
            <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Local development code: <strong className="font-mono">{developmentCode}</strong>
            </p>
          )}
        </div>
      )}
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
      {claim && (
        <div
          className="flex gap-3 rounded-lg border border-t-success/30 bg-t-success/10 px-3 py-3 text-sm text-t-ink sm:col-span-2"
          role="status"
        >
          <BadgeCheck className="mt-0.5 size-5 shrink-0 text-t-success" aria-hidden="true" />
          <p>
            This number belongs to your existing ANKUARU profile{" "}
            <strong>{claim.business_name ?? claim.display_name}</strong>. Creating your account
            claims it, together with its listings. Your name{claim.city ? " and city" : ""} carry
            over from that profile.
          </p>
        </div>
      )}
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
        placeholder="8+ characters"
        error={errors.password?.message}
        {...form.register("password")}
      />
      <div className="empty:hidden sm:col-span-2">
        <FormAlert message={failure} />
      </div>
      <div className="sm:col-span-2">
        <SubmitButton
          pending={isSubmitting}
          label={claim ? "Claim profile and create account" : "Create account"}
          disabled={!otpSentTo || otpSentTo !== phone.trim()}
        />
      </div>
    </form>
  );
}
