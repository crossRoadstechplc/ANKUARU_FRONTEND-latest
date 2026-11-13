import { API_BASE_URL, apiError } from "@/shared/api/client";
import {
  authHeaders,
  clearSession,
  readSession,
  saveSession,
  type AccountUser,
} from "@/features/auth/lib/session";
import { useSessionStore } from "@/features/auth/stores/session-store";

type SessionResponse = {
  user: AccountUser;
  access_token: string;
  expires_at: string;
};

export type Registration = {
  email: string;
  password: string;
  display_name: string;
  role: AccountUser["role"];
  phone: string;
  city: string;
  phone_otp: string;
};

export type PhoneOtpResponse = {
  phone: string;
  expires_at: string;
  development_code?: string;
};

/** A legacy profile that creating an account with this phone number will claim. */
export type ClaimableProfile = {
  display_name: string;
  business_name: string | null;
  city: string | null;
};

async function startSession(path: string, body: object, fallback: string) {
  const response = await fetch(`${API_BASE_URL}/api/auth/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw await apiError(response, fallback);
  const result = (await response.json()) as SessionResponse;
  saveSession({ token: result.access_token, expiresAt: result.expires_at, user: result.user });
  return result.user;
}

/** What Telegram's login widget hands back; passed to the API unchanged. */
export type TelegramLogin = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
};

export type TelegramConfig = {
  enabled: boolean;
  bot_username: string | null;
  bot_id: string | null;
};

export async function fetchTelegramConfig(): Promise<TelegramConfig> {
  const response = await fetch(`${API_BASE_URL}/api/auth/telegram/config`);
  if (!response.ok) throw await apiError(response, "Unable to load Telegram sign-in");
  return (await response.json()) as TelegramConfig;
}

/**
 * Signs in with a Telegram login. Returns the account when Telegram is already
 * linked; otherwise what the visitor needs to finish signing up.
 */
export async function telegramSignIn(
  login: TelegramLogin,
): Promise<
  | { status: "signed_in"; user: AccountUser }
  | { status: "needs_phone"; display_name: string; claimable_profile: ClaimableProfile | null }
> {
  const response = await fetch(`${API_BASE_URL}/api/auth/telegram`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(login),
  });
  if (!response.ok) throw await apiError(response, "Unable to sign in with Telegram");
  const result = (await response.json()) as
    | (SessionResponse & { status: "signed_in" })
    | { status: "needs_phone"; display_name: string; claimable_profile: ClaimableProfile | null };
  if (result.status === "signed_in") {
    saveSession({ token: result.access_token, expiresAt: result.expires_at, user: result.user });
    return { status: "signed_in", user: result.user };
  }
  return result;
}

/** Finishes a Telegram sign-up with a verified phone number. */
export function telegramRegister(input: {
  telegram: TelegramLogin;
  phone: string;
  phone_otp: string;
  city?: string | undefined;
  role: AccountUser["role"];
}) {
  return startSession("telegram/register", input, "Unable to finish signing up with Telegram");
}

export function signIn(email: string, password: string) {
  return startSession("login", { email, password }, "Unable to sign in");
}

export function register(input: Registration) {
  return startSession("register", input, "Unable to create your account");
}

export async function requestPhoneOtp(phone: string): Promise<PhoneOtpResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/phone-otp`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ phone }),
  });
  if (!response.ok) throw await apiError(response, "Unable to send a phone verification code");
  return (await response.json()) as PhoneOtpResponse;
}

/** Checks a sign-up code without using it and returns the profile the phone will claim, if any. */
export async function checkPhoneOtp(phone: string, phoneOtp: string) {
  const response = await fetch(`${API_BASE_URL}/api/auth/phone-otp/check`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ phone, phone_otp: phoneOtp }),
  });
  if (!response.ok) throw await apiError(response, "Unable to check your phone code");
  return (await response.json()) as { phone: string; claimable_profile: ClaimableProfile | null };
}

export async function verifyPhoneOtp(phone: string, phoneOtp: string) {
  const response = await authorizedFetch("/api/auth/phone-otp/verify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ phone, phone_otp: phoneOtp }),
  });
  if (!response.ok) throw await apiError(response, "Unable to verify phone number");
  const { user } = (await response.json()) as { user: AccountUser };
  useSessionStore.getState().updateUser(user);
  return user;
}

/** Saves the editable trader profile fields supported by the API. */
export async function updateProfile(input: Pick<AccountUser, "display_name" | "role" | "city">) {
  const response = await authorizedFetch("/api/auth/me", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw await apiError(response, "Unable to update your profile");
  const { user } = (await response.json()) as { user: AccountUser };
  useSessionStore.getState().updateUser(user);
  return user;
}

/** Ends the session locally even when the API cannot be reached. */
export async function signOut() {
  const headers = authHeaders();
  clearSession();
  if (!headers["authorization"]) return;
  await fetch(`${API_BASE_URL}/api/auth/logout`, { method: "POST", headers }).catch(() => {});
}

/** Re-reads the signed-in account, so role and status changes show without signing in again. */
export async function refreshAccount() {
  if (!readSession()) return null;
  const response = await authorizedFetch("/api/auth/me");
  if (!response.ok) return null;
  const { user } = (await response.json()) as { user: AccountUser };
  useSessionStore.getState().updateUser(user);
  return user;
}

/**
 * `fetch` against the API with the session's Bearer token. A 401 means the
 * session was revoked or expired, so it is cleared and the UI signs out.
 */
export async function authorizedFetch(path: string, init: RequestInit = {}) {
  const headers = { ...authHeaders(), ...(init.headers as Record<string, string> | undefined) };
  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  if (response.status === 401 && readSession()) clearSession();
  return response;
}
