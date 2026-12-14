import { KeyRound, LockKeyhole, Phone } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import {
  fetchPhoneSignInMethod,
  phoneSignIn,
  pinSignIn,
  requestPhoneOtp,
  setPin,
} from "@/features/auth/api/auth.api";
import {
  forgetPhone,
  maskPhone,
  readKnownPhone,
  rememberPhone,
} from "@/features/auth/lib/known-phone";
import type { AccountUser } from "@/features/auth/lib/session";
import { phonePattern, sixDigitPattern } from "@/features/auth/schemas/auth.schema";
import { isStaffRole } from "@/features/admin/lib/roles";
import { ApiRequestError } from "@/shared/api/client";

import { AuthField } from "./auth-field";
import { FormAlert } from "./form-alert";
import { SubmitButton } from "./submit-button";
import { useLanguage } from "@/shared/i18n/use-language";
import type { MessageKey } from "@/shared/i18n/use-language";

/**
 * - phone: the trader enters their number.
 * - pin: a number with a PIN signs in with it.
 * - code: the first time (or after a forgotten / locked PIN) an SMS code signs in.
 * - set-pin: after a code sign-in, the trader chooses the PIN for next time.
 */
type Step = "phone" | "pin" | "code" | "set-pin";

const errorMessage = (error: unknown, fallback: MessageKey) =>
  error instanceof Error ? error.message : fallback;

/**
 * Trader sign-in. A number verifies with an SMS code once (which also creates
 * the account: there is no separate sign-up), sets a 6-digit PIN, and from then
 * on signs in with the PIN. "Forgot PIN" goes back through an SMS code.
 */
export function PhoneSignInForm({
  onSignedIn,
}: {
  /** Runs after signing in; throwing shows its message as the form's error. */
  onSignedIn: (user: AccountUser) => void | Promise<void>;
}) {
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  /** The number as the API normalised it (+2519…). */
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [code, setCode] = useState("");
  const [pin, setPinValue] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  /** True when the trader came through "Forgot PIN": they must choose a new one. */
  const [resetting, setResetting] = useState(false);
  const [signedInUser, setSignedInUser] = useState<AccountUser | null>(null);
  const [developmentCode, setDevelopmentCode] = useState("");
  const [notice, setNotice] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const { t } = useLanguage();
  /** Set when this device signed in with this number before: only the PIN is asked for. */
  const [knownPhone, setKnownPhone] = useState<string | null>(null);

  // Read after mount: browser storage does not exist during the server render.
  useEffect(() => {
    const remembered = readKnownPhone();
    if (!remembered) return;
    setKnownPhone(remembered);
    setVerifiedPhone(remembered);
    setStep("pin");
  }, []);

  const run = async (work: () => Promise<void>, fallback: MessageKey) => {
    setFailure("");
    setFieldError("");
    setBusy(true);
    try {
      await work();
    } catch (error) {
      setFailure(errorMessage(error, fallback));
    } finally {
      setBusy(false);
    }
  };

  const sendCode = async (to: string, message: MessageKey) => {
    const result = await requestPhoneOtp(to);
    setVerifiedPhone(result.phone);
    setDevelopmentCode(result.development_code ?? "");
    setCode("");
    setNotice(t(message, { phone: result.phone }));
    setStep("code");
  };

  const finish = async (user: AccountUser) => {
    await onSignedIn(user);
    // Next time on this device, the PIN alone is enough. Staff never use trader PINs.
    if (!isStaffRole(user.account_role) && verifiedPhone) rememberPhone(verifiedPhone);
  };

  const submitPhone = () => {
    if (!phonePattern.test(phone.trim())) {
      setFieldError("validation.mobileInvalid");
      return;
    }
    void run(async () => {
      const { phone: normalised, method } = await fetchPhoneSignInMethod(phone.trim());
      setVerifiedPhone(normalised);
      if (method === "pin") {
        setPinValue("");
        setNotice("");
        setStep("pin");
      } else {
        await sendCode(normalised, "auth.codeSent");
      }
    }, "auth.unableToContinue");
  };

  const submitPin = () => {
    if (!sixDigitPattern.test(pin)) {
      setFieldError("validation.pinInvalid");
      return;
    }
    void run(async () => {
      try {
        await finish(await pinSignIn(verifiedPhone, pin));
      } catch (error) {
        // Too many wrong PINs: only an SMS code works now, and it leads to a new PIN.
        if (error instanceof ApiRequestError && error.status === 423) {
          setResetting(true);
          await sendCode(verifiedPhone, "auth.pinLockedCodeSent");
          return;
        }
        setPinValue("");
        throw error;
      }
    }, "auth.unableToSignIn");
  };

  const submitCode = () => {
    if (!sixDigitPattern.test(code.trim())) {
      setFieldError("validation.codeInvalid");
      return;
    }
    void run(async () => {
      const user = await phoneSignIn(verifiedPhone, code.trim());
      // Staff do not use trader PINs; the page turns them away.
      if (isStaffRole(user.account_role) || (user.has_pin && !resetting)) {
        await finish(user);
        return;
      }
      setSignedInUser(user);
      setNewPin("");
      setConfirmPin("");
      setNotice("");
      setStep("set-pin");
    }, "auth.unableToSignIn");
  };

  const submitNewPin = () => {
    if (!sixDigitPattern.test(newPin)) {
      setFieldError("validation.pinInvalid");
      return;
    }
    if (newPin !== confirmPin) {
      setFieldError("validation.pinMismatch");
      return;
    }
    void run(async () => {
      const user = await setPin(newPin);
      await finish({ ...signedInUser, ...user });
    }, "auth.unableToSavePin");
  };

  const forgotPin = () =>
    void run(async () => {
      setResetting(true);
      await sendCode(verifiedPhone, "auth.resetCodeSent");
    }, "auth.unableToSendCode");

  const changeNumber = () => {
    setKnownPhone(null);
    setStep("phone");
    setVerifiedPhone("");
    setCode("");
    setPinValue("");
    setResetting(false);
    setDevelopmentCode("");
    setNotice("");
    setFieldError("");
    setFailure("");
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (step === "phone") submitPhone();
    else if (step === "pin") submitPin();
    else if (step === "code") submitCode();
    else submitNewPin();
  };

  const digits = (value: string) => value.replace(/\D/g, "").slice(0, 6);
  const numberLine =
    knownPhone && step === "pin" ? (
      <p className="text-sm text-t-muted">
        {t("auth.welcomeBack")} · <span className="font-medium text-t-ink">{maskPhone(knownPhone)}</span>{" "}
        <button
          type="button"
          onClick={() => {
            // Someone else on this device: forget the number and ask for theirs.
            forgetPhone();
            setPhone("");
            changeNumber();
          }}
          className="font-medium text-t-primary hover:underline"
        >
          {t("auth.notYou")}
        </button>
      </p>
    ) : (
      <p className="text-sm text-t-muted">
        <span className="font-medium text-t-ink">{verifiedPhone}</span>{" "}
        <button
          type="button"
          onClick={changeNumber}
          className="font-medium text-t-primary hover:underline"
        >
          {t("auth.change")}
        </button>
      </p>
    );

  return (
    <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
      {step === "phone" && (
        <AuthField
          label={t("auth.phoneNumber")}
          icon={Phone}
          type="tel"
          autoComplete="tel"
          placeholder={t("auth.phonePlaceholder")}
          autoFocus
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          error={fieldError || undefined}
        />
      )}

      {step === "pin" && (
        <>
          {numberLine}
          <AuthField
            key="pin"
            label={t("auth.pin")}
            icon={LockKeyhole}
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            maxLength={6}
            placeholder={t("auth.pinPlaceholder")}
            autoFocus
            value={pin}
            onChange={(event) => setPinValue(digits(event.target.value))}
            error={fieldError || undefined}
          />
        </>
      )}

      {step === "code" && (
        <>
          {numberLine}
          {notice && (
            <p className="text-xs text-t-success" role="status">
              {notice}
            </p>
          )}
          {developmentCode && (
            <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
              {t("auth.devCode")} <strong className="font-mono">{developmentCode}</strong>
            </p>
          )}
          <AuthField
            key="code"
            label={t("auth.verificationCode")}
            icon={KeyRound}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder={t("auth.codePlaceholder")}
            autoFocus
            value={code}
            onChange={(event) => setCode(digits(event.target.value))}
            error={fieldError || undefined}
          />
        </>
      )}

      {step === "set-pin" && (
        <>
          <p className="text-sm text-t-muted">
            {t("auth.choosePinIntro")}
          </p>
          <AuthField
            key="new-pin"
            label={t("auth.newPin")}
            icon={LockKeyhole}
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={6}
            placeholder={t("auth.pinPlaceholder")}
            autoFocus
            value={newPin}
            onChange={(event) => setNewPin(digits(event.target.value))}
          />
          <AuthField
            label={t("auth.confirmPin")}
            icon={LockKeyhole}
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={6}
            placeholder={t("auth.enterAgain")}
            value={confirmPin}
            onChange={(event) => setConfirmPin(digits(event.target.value))}
            error={fieldError || undefined}
          />
        </>
      )}

      <FormAlert message={failure} />
      <SubmitButton
        pending={busy}
        label={
          step === "phone"
            ? t("common.continue")
            : step === "pin" || step === "code"
              ? t("common.signIn")
              : t("auth.savePinContinue")
        }
      />

      {step === "pin" && (
        <button
          type="button"
          onClick={forgotPin}
          disabled={busy}
          className="block w-full text-center text-sm text-t-muted hover:text-t-ink disabled:opacity-50"
        >
          {t("auth.forgotPin")}
        </button>
      )}
      {step === "code" && (
        <button
          type="button"
          onClick={() =>
            void run(
              () => sendCode(verifiedPhone, "auth.newCodeSent"),
              "auth.unableToSendCode",
            )
          }
          disabled={busy}
          className="block w-full text-center text-sm text-t-muted hover:text-t-ink disabled:opacity-50"
        >
          {t("auth.sendNewCode")}
        </button>
      )}
    </form>
  );
}
