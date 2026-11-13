import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, MapPin, Phone } from "lucide-react";
import { useState } from "react";

import {
  fetchTelegramConfig,
  requestPhoneOtp,
  telegramRegister,
  telegramSignIn,
  type ClaimableProfile,
  type TelegramLogin,
} from "@/features/auth/api/auth.api";
import type { AccountUser } from "@/features/auth/lib/session";

import { AuthField } from "./auth-field";
import { FormAlert } from "./form-alert";

declare global {
  interface Window {
    Telegram?: {
      Login?: {
        auth: (
          options: { bot_id: string; request_access?: "write" },
          callback: (login: TelegramLogin | false) => void,
        ) => void;
      };
    };
  }
}

const WIDGET_SRC = "https://telegram.org/js/telegram-widget.js?22";
let widgetLoading: Promise<void> | null = null;

/** Loads Telegram's login script once; its popup does the actual sign-in. */
function loadTelegramWidget() {
  if (window.Telegram?.Login) return Promise.resolve();
  widgetLoading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = WIDGET_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      widgetLoading = null;
      reject(new Error("Telegram could not be reached. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });
  return widgetLoading;
}

type Pending = { login: TelegramLogin; name: string; claim: ClaimableProfile | null };

/**
 * "Continue with Telegram" on the sign-in page. Hidden until the API has a bot.
 * A linked Telegram signs straight in; a new one finishes with a phone code.
 */
export function TelegramSignIn({
  onSignedIn,
  onStepChange,
}: {
  onSignedIn: (user: AccountUser) => void;
  /** True while the "finish signing up" step replaces the rest of the page. */
  onStepChange?: (active: boolean) => void;
}) {
  const config = useQuery({
    queryKey: ["auth", "telegram-config"],
    queryFn: fetchTelegramConfig,
    staleTime: 5 * 60_000,
  });
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);

  const botId = config.data?.enabled ? config.data.bot_id : null;
  if (!botId) return null;

  if (pending) {
    return (
      <TelegramFinish
        pending={pending}
        onCancel={() => {
          setPending(null);
          onStepChange?.(false);
        }}
        onSignedIn={onSignedIn}
      />
    );
  }

  const start = async () => {
    setFailure("");
    setBusy(true);
    try {
      await loadTelegramWidget();
      window.Telegram?.Login?.auth({ bot_id: botId, request_access: "write" }, (login) => {
        if (!login) {
          setBusy(false);
          return;
        }
        telegramSignIn(login)
          .then((result) => {
            if (result.status === "signed_in") {
              onSignedIn(result.user);
              return;
            }
            setPending({ login, name: result.display_name, claim: result.claimable_profile });
            onStepChange?.(true);
          })
          .catch((error: unknown) =>
            setFailure(error instanceof Error ? error.message : "Telegram sign-in failed."),
          )
          .finally(() => setBusy(false));
      });
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Telegram sign-in failed.");
      setBusy(false);
    }
  };

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-t-muted">
        <span className="h-px flex-1 bg-t-border" />
        or
        <span className="h-px flex-1 bg-t-border" />
      </div>
      <button
        type="button"
        onClick={() => void start()}
        disabled={busy}
        className="ank-btn mt-4 inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-[#229ED9] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#1c8dc2] disabled:opacity-60"
      >
        <TelegramIcon />
        {busy ? "Waiting for Telegram…" : "Continue with Telegram"}
      </button>
      {failure && (
        <div className="mt-3">
          <FormAlert message={failure} />
        </div>
      )}
    </div>
  );
}

const control =
  "mt-1.5 h-11 w-full rounded-lg border border-t-border bg-t-surface px-3 text-sm text-t-ink outline-none transition focus:border-t-primary focus:ring-4 focus:ring-t-primary/10";

/** First Telegram sign-in: confirm a phone number (and city) to create the account. */
function TelegramFinish({
  pending,
  onCancel,
  onSignedIn,
}: {
  pending: Pending;
  onCancel: () => void;
  onSignedIn: (user: AccountUser) => void;
}) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [city, setCity] = useState("");
  const [role, setRole] = useState<AccountUser["role"]>("both");
  const [sentTo, setSentTo] = useState("");
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const needsCity = !pending.claim?.city;

  const sendCode = async () => {
    setFailure("");
    setSending(true);
    try {
      const result = await requestPhoneOtp(phone);
      setSentTo(phone.trim());
      setNotice(`Enter the 6-digit code sent to ${result.phone}.`);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Unable to send your phone code.");
    } finally {
      setSending(false);
    }
  };

  const submit = async () => {
    setFailure("");
    if (!/^\d{6}$/.test(code)) return setFailure("Enter the 6-digit code sent to your phone.");
    if (needsCity && !city.trim()) return setFailure("Enter your city.");
    setSubmitting(true);
    try {
      const user = await telegramRegister({
        telegram: pending.login,
        phone,
        phone_otp: code,
        city: city.trim() || undefined,
        role,
      });
      onSignedIn(user);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Unable to finish signing up.");
      setSubmitting(false);
    }
  };

  return (
    <form
      className="mt-6 space-y-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="text-center">
        <p className="font-semibold text-t-ink">Welcome, {pending.name}</p>
        <p className="mt-1 text-sm text-t-muted">
          Confirm your phone number to finish signing up with Telegram.
        </p>
      </div>
      {pending.claim && (
        <div
          className="flex gap-3 rounded-lg border border-t-success/30 bg-t-success/10 px-3 py-3 text-sm text-t-ink"
          role="status"
        >
          <BadgeCheck className="mt-0.5 size-5 shrink-0 text-t-success" aria-hidden="true" />
          <p>
            Your Telegram is linked to the existing ANKUARU profile{" "}
            <strong>{pending.claim.business_name ?? pending.claim.display_name}</strong>. Finishing
            sign-up claims it, together with its listings.
          </p>
        </div>
      )}
      <AuthField
        label="Phone number"
        icon={Phone}
        type="tel"
        autoComplete="tel"
        placeholder="+251 9… or 09…"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
      />
      <button
        type="button"
        onClick={() => void sendCode()}
        disabled={sending || submitting || !phone.trim()}
        className="ank-btn h-11 w-full rounded-lg border border-t-border px-4 text-sm font-semibold text-t-ink hover:bg-t-bg disabled:opacity-50"
      >
        {sending ? "Sending code…" : sentTo ? "Send another code" : "Verify phone number"}
      </button>
      {notice && (
        <p className="text-xs text-t-success" role="status">
          {notice}
        </p>
      )}
      <AuthField
        label="Phone verification code"
        icon={Phone}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="6-digit code"
        disabled={!sentTo}
        value={code}
        onChange={(event) => setCode(event.target.value)}
      />
      {needsCity && (
        <AuthField
          label="City"
          icon={MapPin}
          autoComplete="address-level2"
          value={city}
          onChange={(event) => setCity(event.target.value)}
        />
      )}
      <label className="block text-sm font-medium">
        I trade as a
        <select
          className={control}
          value={role}
          onChange={(event) => setRole(event.target.value as AccountUser["role"])}
        >
          <option value="buyer">Buyer</option>
          <option value="seller">Seller</option>
          <option value="both">Buyer and seller</option>
        </select>
      </label>
      <FormAlert message={failure} />
      <button
        type="submit"
        disabled={submitting || !sentTo || sentTo !== phone.trim()}
        className="ank-btn h-11 w-full rounded-xl bg-t-cta text-sm font-semibold text-white disabled:opacity-60"
      >
        {submitting ? "Creating account…" : "Create account"}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="block w-full text-center text-sm text-t-muted hover:text-t-ink"
      >
        Use email instead
      </button>
    </form>
  );
}

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M21.94 4.3a1.2 1.2 0 0 0-1.62-1.3L2.84 9.74c-1.06.41-1.04 1.92.03 2.3l4.3 1.53 1.66 5.33c.22.7 1.1.91 1.62.39l2.44-2.43 4.37 3.21c.64.47 1.56.11 1.71-.67L21.94 4.3ZM9.6 13.9l8.2-6.36-6.54 7.36-.27 2.82-1.4-3.82Z" />
    </svg>
  );
}
