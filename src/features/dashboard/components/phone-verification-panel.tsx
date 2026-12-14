import { useState } from "react";
import { BadgeCheck, LoaderCircle, Phone } from "lucide-react";

import { requestPhoneOtp, verifyPhoneOtp } from "@/features/auth/api/auth.api";
import { useSession } from "@/features/auth/hooks/use-session";
import { DashPanel } from "@/features/dashboard/components/dash-shell";
import { useLanguage, type MessageKey } from "@/shared/i18n/use-language";

const field =
  "mt-1 w-full rounded-xl border border-t-border bg-t-surface px-3 py-2.5 text-sm outline-none focus:border-t-primary focus:ring-2 focus:ring-t-primary/15";

export function PhoneVerificationPanel() {
  const { user } = useSession();
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [developmentCode, setDevelopmentCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { t, tx } = useLanguage();
  const [success, setSuccess] = useState<MessageKey | "">("");

  if (user?.phone_verified) {
    return (
      <DashPanel title={t("phone.title")}>
        <p className="flex items-center gap-2 text-sm text-t-ink">
          <BadgeCheck className="h-4 w-4 text-t-success" aria-hidden /> {user.phone}
        </p>
        <p className="mt-1 text-xs text-t-muted">{t("phone.complete")}</p>
      </DashPanel>
    );
  }

  const sendCode = async () => {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const result = await requestPhoneOtp(phone);
      setSentTo(phone.trim());
      setDevelopmentCode(result.development_code ?? "");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "phone.sendFailed");
    } finally {
      setBusy(false);
    }
  };

  const confirmCode = async () => {
    setBusy(true);
    setError("");
    try {
      await verifyPhoneOtp(phone, code);
      setSuccess("phone.verified");
      setSentTo("");
      setCode("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "phone.verifyFailed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashPanel title={t("phone.verificationTitle")}>
      <p className="mb-4 text-sm text-t-muted">
        {t("phone.intro")}
      </p>
      <label className="block text-sm font-semibold text-t-ink">
        {t("phone.title")}
        <span className="relative block">
          <Phone
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-t-muted"
            aria-hidden
          />
          <input
            type="tel"
            autoComplete="tel"
            className={`${field} pl-10`}
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
              setSentTo("");
              setDevelopmentCode("");
              setCode("");
            }}
            placeholder={t("phone.placeholder")}
          />
        </span>
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void sendCode()}
          disabled={busy || !phone.trim()}
          className="ank-btn min-h-10 rounded-lg border border-t-border px-3 text-sm font-semibold disabled:opacity-50"
        >
          {busy && !sentTo ? t("phone.sending") : sentTo ? t("phone.sendAnother") : t("phone.send")}
        </button>
        {sentTo && <span className="text-xs text-t-muted">{t("phone.sentTo", { phone: sentTo })}</span>}
      </div>
      {developmentCode && (
        <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {t("phone.devCode")} <strong className="font-mono">{developmentCode}</strong>
        </p>
      )}
      {sentTo && (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            className={`${field} mt-0 sm:max-w-48`}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder={t("phone.codePlaceholder")}
            aria-label={t("phone.codeLabel")}
          />
          <button
            type="button"
            onClick={() => void confirmCode()}
            disabled={busy || code.length !== 6}
            className="ank-btn inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-t-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />} {t("phone.verify")}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {tx(error)}
        </p>
      )}
      {success && (
        <p role="status" className="mt-3 text-sm text-t-success">
          {success && t(success)}
        </p>
      )}
    </DashPanel>
  );
}
